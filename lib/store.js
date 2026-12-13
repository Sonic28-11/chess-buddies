// Where accounts, sessions, friends and challenges are kept.
//
// Two modes, chosen by the environment:
//   DATABASE_URL set  -> a hosted Postgres over HTTP (see lib/pg-http.js), so
//                        the data survives a deploy on a host with no disk.
//   DATABASE_URL empty -> the JSON files under DATA_DIR, exactly as before, so
//                        a local run and the whole test suite need no database.
//
// Rooms stay on the local disk in both modes: a room is a live thing that ends,
// and the free host keeps it across a restart on its own.
import fs from 'node:fs';
import path from 'node:path';
import { createPgHttp } from './pg-http.js';

const TABLE = 'chess_kv';
const KINDS = ['account', 'session', 'challenge'];

function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
}

function writeJson(file, value) {
  fs.writeFileSync(file, JSON.stringify(value));
}

export function createStore({ dataDir, databaseUrl, log = () => {} }) {
  const files = {
    accounts: path.join(dataDir, 'accounts.json'),
    sessions: path.join(dataDir, 'sessions.json'),
    social: path.join(dataDir, 'social.json'),
  };

  if (!databaseUrl) {
    return {
      mode: 'files',
      where: dataDir,
      async load() {
        return {
          accounts: readJson(files.accounts, []),
          sessions: readJson(files.sessions, []),
          challenges: readJson(files.social, []),
        };
      },
      async save({ accounts, sessions, challenges }) {
        writeJson(files.accounts, accounts);
        writeJson(files.sessions, sessions);
        writeJson(files.social, challenges);
      },
    };
  }

  const db = createPgHttp(databaseUrl);

  const upsert = `
    insert into ${TABLE} (kind, id, doc)
    select * from unnest($1::text[], $2::text[], $3::text[])
    on conflict (kind, id) do update set doc = excluded.doc, updated_at = now()`;
  const prune = `delete from ${TABLE} where kind = $1 and not (id = any($2::text[]))`;

  return {
    mode: 'postgres',
    where: db.endpoint,
    async load() {
      await db.query(
        `create table if not exists ${TABLE} (
           kind text not null,
           id text not null,
           doc text not null,
           updated_at timestamptz not null default now(),
           primary key (kind, id)
         )`,
        []
      );
      const out = await db.query(`select kind, id, doc from ${TABLE}`, []);
      const loaded = { accounts: [], sessions: [], challenges: [] };
      const bucket = { account: 'accounts', session: 'sessions', challenge: 'challenges' };
      for (const row of out.rows) {
        const [kind, id, doc] = row;
        const target = bucket[kind];
        if (!target) continue;
        let parsed;
        try {
          parsed = JSON.parse(doc);
        } catch {
          continue;
        }
        if (kind === 'session') parsed.token = id;
        loaded[target].push(parsed);
      }
      log(`loaded ${loaded.accounts.length} accounts, ${loaded.sessions.length} sessions from the database`);
      return loaded;
    },
    async save({ accounts, sessions, challenges }) {
      const rows = {
        account: accounts.map((a) => [a.key, a]),
        session: sessions.map((s) => [s.token, s]),
        challenge: challenges.map((c) => [c.id, c]),
      };
      const statements = [];
      for (const kind of KINDS) {
        const ids = rows[kind].map(([id]) => id);
        const docs = rows[kind].map(([, doc]) => {
          if (kind === 'session') {
            const { token, ...rest } = doc;
            return JSON.stringify(rest);
          }
          return JSON.stringify(doc);
        });
        statements.push({ query: upsert, params: [Array(ids.length).fill(kind), ids, docs] });
        statements.push({ query: prune, params: [kind, ids] });
      }
      await db.batch(statements);
    },
  };
}
