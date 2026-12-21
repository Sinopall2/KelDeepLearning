/**
 * Prisma tiruan untuk pengujian route handler.
 *
 * Hanya mengimplementasikan operasi yang dipakai alur tiket: kode tiket,
 * pembuatan tiket, penyimpanan prediksi, koreksi, dan pembacaan Setting.
 * Data disimpan di memori sehingga pengujian tidak menyentuh database demo.
 */

type Row = Record<string, unknown>;

export interface FakePrismaState {
  tickets: Row[];
  predictionLogs: Row[];
  ticketEvents: Row[];
  corrections: Row[];
  settings: Row[];
  users: Row[];
}

let counter = 0;

function nextId(prefix: string): string {
  counter += 1;
  return `${prefix}_${counter}`;
}

export const fakePrismaState: FakePrismaState = {
  tickets: [],
  predictionLogs: [],
  ticketEvents: [],
  corrections: [],
  settings: [],
  users: [],
};

export function resetFakePrisma(): void {
  counter = 0;
  fakePrismaState.tickets.length = 0;
  fakePrismaState.predictionLogs.length = 0;
  fakePrismaState.ticketEvents.length = 0;
  fakePrismaState.corrections.length = 0;
  fakePrismaState.settings.length = 0;
  fakePrismaState.users.length = 0;
}

function isPlainObject(value: unknown): value is Row {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function compareValues(a: unknown, b: unknown): number {
  if (a instanceof Date && b instanceof Date) {
    return a.getTime() - b.getTime();
  }
  if (typeof a === "number" && typeof b === "number") {
    return a - b;
  }
  return String(a).localeCompare(String(b));
}

function matchesValue(actual: unknown, expected: unknown): boolean {
  if (!isPlainObject(expected)) {
    return actual === expected;
  }

  if ("not" in expected) {
    return !matchesValue(actual, expected.not);
  }
  if (typeof expected.startsWith === "string") {
    return typeof actual === "string" && actual.startsWith(expected.startsWith);
  }
  if (typeof expected.contains === "string") {
    if (typeof actual !== "string") return false;
    return expected.mode === "insensitive"
      ? actual.toLowerCase().includes(expected.contains.toLowerCase())
      : actual.includes(expected.contains);
  }

  const actualDate = actual instanceof Date ? actual : new Date(String(actual));
  const hasBoundary =
    expected.gte instanceof Date ||
    expected.lte instanceof Date ||
    expected.gt instanceof Date ||
    expected.lt instanceof Date;
  if (hasBoundary) {
    if (Number.isNaN(actualDate.getTime())) {
      return false;
    }
    if (expected.gte instanceof Date && actualDate.getTime() < expected.gte.getTime()) {
      return false;
    }
    if (expected.lte instanceof Date && actualDate.getTime() > expected.lte.getTime()) {
      return false;
    }
    if (expected.gt instanceof Date && actualDate.getTime() <= expected.gt.getTime()) {
      return false;
    }
    if (expected.lt instanceof Date && actualDate.getTime() >= expected.lt.getTime()) {
      return false;
    }
    return true;
  }

  return true;
}

function matchesWhere(row: Row, where: Row | undefined): boolean {
  if (!where) {
    return true;
  }
  return Object.entries(where).every(([key, expected]) => {
    if (key === "OR" && Array.isArray(expected)) {
      return expected.some((item) => isPlainObject(item) && matchesWhere(row, item));
    }
    if (key === "AND" && Array.isArray(expected)) {
      return expected.every((item) => isPlainObject(item) && matchesWhere(row, item));
    }
    return matchesValue(row[key], expected);
  });
}

function sortRows(rows: Row[], orderBy: unknown): Row[] {
  if (!orderBy) {
    return rows;
  }
  const clauses = (Array.isArray(orderBy) ? orderBy : [orderBy]).filter(isPlainObject);
  return [...rows].sort((left, right) => {
    for (const clause of clauses) {
      for (const [field, direction] of Object.entries(clause)) {
        const result = compareValues(left[field], right[field]);
        if (result !== 0) {
          return direction === "asc" ? result : -result;
        }
      }
    }
    return 0;
  });
}

function resolveRelation(row: Row, key: string, args: unknown): unknown {
  // Relasi yang dipakai pengujian: Ticket.events. Relasi lain diambil apa adanya
  // dari baris (mis. field yang sudah didenormalisasi).
  if (key === "events") {
    let events = fakePrismaState.ticketEvents.filter((event) => event.ticketId === row.id);
    if (isPlainObject(args)) {
      const where = args.where;
      if (isPlainObject(where)) {
        events = events.filter((event) => matchesWhere(event, where));
      }
      if (args.orderBy) {
        events = sortRows(events, args.orderBy);
      }
      if (typeof args.take === "number") {
        events = events.slice(0, args.take);
      }
    }
    const nestedSelect = isPlainObject(args) ? args.select : undefined;
    return events.map((event) => selectFields(event, nestedSelect));
  }
  return row[key];
}

function selectFields(row: Row, select: unknown): Row {
  if (!isPlainObject(select)) {
    return row;
  }
  const selected: Row = {};
  for (const [key, include] of Object.entries(select)) {
    if (!include) {
      continue;
    }
    selected[key] = isPlainObject(include)
      ? resolveRelation(row, key, include)
      : resolveRelation(row, key, undefined);
  }
  return selected;
}

function createNested(row: Row, nested: unknown, handler: (data: Row) => void): void {
  if (!isPlainObject(nested) || !isPlainObject(nested.create)) {
    return;
  }
  const items = Array.isArray(nested.create) ? nested.create : [nested.create];
  for (const item of items) {
    if (isPlainObject(item)) {
      handler({ ...item, ticketId: row.id });
    }
  }
}

function addEvent(data: Row): Row {
  const event = {
    id: nextId("event"),
    createdAt: new Date(),
    ...data,
  };
  fakePrismaState.ticketEvents.push(event);
  return event;
}

function addPredictionLog(data: Row): Row {
  const log = {
    id: nextId("log"),
    createdAt: new Date(),
    ...data,
  };
  fakePrismaState.predictionLogs.push(log);
  return log;
}

function addCorrection(data: Row): Row {
  const correction = {
    id: nextId("correction"),
    createdAt: new Date(),
    ...data,
  };
  fakePrismaState.corrections.push(correction);
  return correction;
}

function applyUpdate(row: Row, data: Row): void {
  for (const [key, value] of Object.entries(data)) {
    if (key === "updatedBy" && isPlainObject(value) && isPlainObject(value.connect)) {
      row.updatedById = value.connect.id;
      continue;
    }
    if (key === "createdBy" && isPlainObject(value) && isPlainObject(value.connect)) {
      row.createdById = value.connect.id;
      continue;
    }
    row[key] = value;
  }
  row.updatedAt = new Date();
}

const ticket = {
  async create({ data, select }: { data: Row; select?: unknown }): Promise<Row> {
    const { events, predictionLogs, corrections, ...fields } = data;
    const now = new Date();
    const row: Row = {
      id: nextId("ticket"),
      status: "BARU",
      isReviewed: false,
      kategoriAi: null,
      prioritasAi: null,
      confidenceKategori: null,
      confidencePrioritas: null,
      kategoriFinal: null,
      prioritasFinal: null,
      modelVersion: null,
      createdAt: now,
      updatedAt: now,
      ...fields,
    };
    fakePrismaState.tickets.push(row);
    createNested(row, events, addEvent);
    createNested(row, predictionLogs, addPredictionLog);
    createNested(row, corrections, addCorrection);
    return selectFields(row, select);
  },

  async update({ where, data }: { where: Row; data: Row }): Promise<Row> {
    const row = fakePrismaState.tickets.find((item) => matchesWhere(item, where));
    if (!row) {
      throw new Error("Ticket tidak ditemukan pada fake Prisma.");
    }
    applyUpdate(row, data);
    return row;
  },

  async findFirst({
    where,
    orderBy,
    select,
  }: {
    where?: Row;
    orderBy?: unknown;
    select?: unknown;
  } = {}): Promise<Row | null> {
    const rows = sortRows(
      fakePrismaState.tickets.filter((item) => matchesWhere(item, where)),
      orderBy,
    );
    return rows[0] ? selectFields(rows[0], select) : null;
  },

  async findUnique({ where, select }: { where: Row; select?: unknown }): Promise<Row | null> {
    const row = fakePrismaState.tickets.find((item) => matchesWhere(item, where)) ?? null;
    return row ? selectFields(row, select) : null;
  },

  async findMany({
    where,
    orderBy,
    skip = 0,
    take,
    select,
  }: {
    where?: Row;
    orderBy?: unknown;
    skip?: number;
    take?: number;
    select?: unknown;
  } = {}): Promise<Row[]> {
    const rows = sortRows(
      fakePrismaState.tickets.filter((item) => matchesWhere(item, where)),
      orderBy,
    );
    const sliced = take === undefined ? rows.slice(skip) : rows.slice(skip, skip + take);
    return sliced.map((row) => selectFields(row, select));
  },

  async count({ where }: { where?: Row } = {}): Promise<number> {
    return fakePrismaState.tickets.filter((item) => matchesWhere(item, where)).length;
  },
};

const predictionLog = {
  async create({ data }: { data: Row }): Promise<Row> {
    return addPredictionLog(data);
  },
};

const ticketEvent = {
  async create({ data }: { data: Row }): Promise<Row> {
    return addEvent(data);
  },
};

const correction = {
  async create({ data }: { data: Row }): Promise<Row> {
    return addCorrection(data);
  },
};

const setting = {
  async findUnique({ where }: { where: Row }): Promise<Row | null> {
    return fakePrismaState.settings.find((item) => matchesWhere(item, where)) ?? null;
  },
};

export interface FakePrisma {
  ticket: typeof ticket;
  predictionLog: typeof predictionLog;
  ticketEvent: typeof ticketEvent;
  correction: typeof correction;
  setting: typeof setting;
  $transaction<T>(callback: (tx: FakePrisma) => Promise<T>): Promise<T>;
}

export const fakePrisma: FakePrisma = {
  ticket,
  predictionLog,
  ticketEvent,
  correction,
  setting,
  async $transaction<T>(callback: (tx: FakePrisma) => Promise<T>): Promise<T> {
    return callback(fakePrisma);
  },
};
