import { ConditionalCheckFailedException } from '@aws-sdk/client-dynamodb';

type Item = Record<string, unknown>;

/** Tiny in-memory DynamoDB that understands only the expressions this app uses. */
export class FakeDdb {
  items = new Map<string, Item>();
  private k = (pk: unknown, sk: unknown) => `${pk}\u0000${sk}`;
  get(pk: string, sk: string) { return this.items.get(this.k(pk, sk)); }
  all() { return [...this.items.values()]; }

  private cond(expr: string | undefined, existing: Item | undefined, names: Record<string, string> = {}, vals: Item = {}) {
    if (!expr) return;
    const fail = () => { throw new ConditionalCheckFailedException({ message: 'cond', $metadata: {} }); };
    if (expr.trim() === 'attribute_not_exists(pk)') { if (existing) fail(); return; }
    const m = expr.match(/^(#\w+|\w+) = (:\w+)$/);
    if (m) { const f = names[m[1]] ?? m[1]; if (!existing || existing[f] !== vals[m[2]]) fail(); return; }
    throw new Error('FakeDdb: unsupported condition ' + expr);
  }

  private update(item: Item, expr: string, names: Record<string, string> = {}, vals: Item = {}) {
    const nm = (x: string) => names[x] ?? x;
    for (const part of expr.split(/\b(?=SET |ADD )/)) {
      const t = part.trim();
      if (t.startsWith('SET ')) {
        for (const a of t.slice(4).split(',')) { const [l, r] = a.split('=').map(x => x.trim()); item[nm(l)] = vals[r]; }
      } else if (t.startsWith('ADD ')) {
        const [l, r] = t.slice(4).trim().split(/\s+/); item[nm(l)] = ((item[nm(l)] as number) ?? 0) + (vals[r] as number);
      }
    }
  }

  private query(i: Item) {
    const vals = i['ExpressionAttributeValues'] as Item;
    const expr = i['KeyConditionExpression'] as string;
    const names = (i['ExpressionAttributeNames'] as Record<string, string>) ?? {};
    let rows: Item[];
    if (i['IndexName']) {
      rows = this.all().filter(r => r['gsi1pk'] === vals[':pk']).sort((a, b) => String(a['gsi1sk']).localeCompare(String(b['gsi1sk'])));
    } else {
      rows = this.all().filter(r => r['pk'] === vals[':pk']);
      if (expr.includes('begins_with')) rows = rows.filter(r => String(r['sk']).startsWith(vals[':prefix'] as string ?? vals[':p'] as string));
      rows.sort((a, b) => String(a['sk']).localeCompare(String(b['sk'])));
    }
    const f = i['FilterExpression'] as string | undefined;
    if (f) {
      if (f.includes('attribute_not_exists')) { const attr = names['#del'] ?? 'deleted'; rows = rows.filter(r => !(attr in r)); }
      else if (f === 'playerId = :pid') rows = rows.filter(r => r['playerId'] === vals[':pid']);
      else throw new Error('FakeDdb: unsupported filter ' + f);
    }
    if (i['ScanIndexForward'] === false) rows.reverse();
    return rows;
  }

  private tx(op: Item) {
    if (op['Put']) { const p = op['Put'] as Item; const it = p['Item'] as Item; this.items.set(this.k(it['pk'], it['sk']), { ...it }); }
    if (op['Delete']) { const k = (op['Delete'] as Item)['Key'] as Item; this.items.delete(this.k(k['pk'], k['sk'])); }
  }

  send = async (cmd: { constructor: { name: string }; input: Item }) => {
    const i = cmd.input;
    switch (cmd.constructor.name) {
      case 'GetCommand': { const k = i['Key'] as Item; const it = this.get(k['pk'] as string, k['sk'] as string); return { Item: it ? { ...it } : undefined }; }
      case 'PutCommand': {
        const it = i['Item'] as Item; const ex = this.get(it['pk'] as string, it['sk'] as string);
        this.cond(i['ConditionExpression'] as string, ex, i['ExpressionAttributeNames'] as never, i['ExpressionAttributeValues'] as never);
        this.items.set(this.k(it['pk'], it['sk']), { ...it }); return {};
      }
      case 'DeleteCommand': { const k = i['Key'] as Item; this.items.delete(this.k(k['pk'], k['sk'])); return {}; }
      case 'UpdateCommand': {
        const k = i['Key'] as Item; const cur = { ...(this.get(k['pk'] as string, k['sk'] as string) ?? { pk: k['pk'], sk: k['sk'] }) };
        this.update(cur, i['UpdateExpression'] as string, i['ExpressionAttributeNames'] as never, i['ExpressionAttributeValues'] as never);
        this.items.set(this.k(k['pk'], k['sk']), cur); return { Attributes: { ...cur } };
      }
      case 'QueryCommand': { const rows = this.query(i); return i['Select'] === 'COUNT' ? { Count: rows.length } : { Items: rows.map(r => ({ ...r })), Count: rows.length }; }
      case 'ScanCommand': {
        const v = i['ExpressionAttributeValues'] as Item;
        return { Items: this.all().filter(r => String(r['sk']).startsWith(v[':p'] as string) && !('kid' in r) && !('deleted' in r)).map(r => ({ ...r })) };
      }
      case 'TransactWriteCommand': { for (const op of i['TransactItems'] as Item[]) this.tx(op); return {}; }
      default: throw new Error('FakeDdb: unsupported ' + cmd.constructor.name);
    }
  };
}

/** In-memory stand-in for the Cognito wrapper. Passwords are compared exactly, like Cognito would. */
export class FakeIdp {
  users = new Map<string, { password: string; sub: string }>();
  failCreate = false;
  authCalls = 0;
  async createUser(username: string, password: string) {
    if (this.failCreate) throw new Error('cognito down');
    if (this.users.has(username)) throw new Error('UsernameExists');
    const sub = 'sub-' + username; this.users.set(username, { password, sub }); return sub;
  }
  async setPassword(username: string, password: string) { const u = this.users.get(username)!; u.password = password; }
  async authenticate(username: string, password: string) {
    this.authCalls++;
    const u = this.users.get(username);
    if (!u || u.password !== password) { const { BadCredentials } = await import('../shared/idp'); throw new BadCredentials(); }
    return { idToken: 'id', accessToken: 'ac', refreshToken: 'rf', expiresIn: 3600, sub: u.sub };
  }
  async deleteUser(username: string) { this.users.delete(username); }
}
