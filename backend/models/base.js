class ModelClient {
  constructor(db, tableName) {
    this.db = db;
    this.table = tableName;
  }

  _buildWhere(where = {}) {
    const keys = Object.keys(where);

    if (keys.length === 0) {
      return { clause: '', values: [] };
    }

    const clause = keys.map((key) => `${key} = ?`).join(' AND ');
    const values = keys.map((key) => where[key]);

    return { clause: `WHERE ${clause}`, values };
  }

  find(where = {}, options = {}) {
    const { clause, values } = this._buildWhere(where);
    const { limit, offset, orderBy } = options;

    let sql = `SELECT * FROM ${this.table} ${clause}`;
    const params = [...values];

    if (orderBy) {
      sql += ` ORDER BY ${orderBy}`;
    }

    if (limit !== undefined) {
      sql += ' LIMIT ?';
      params.push(limit);
    }

    if (offset !== undefined) {
      sql += ' OFFSET ?';
      params.push(offset);
    }

    return this.db.prepare(sql).all(...params);
  }

  findOne(where = {}, options = {}) {
    const results = this.find(where, { ...options, limit: 1 });
    return results[0] ?? null;
  }

  findById(id) {
    return this.findOne({ id });
  }

  create(data) {
    const keys = Object.keys(data);
    const placeholders = keys.map(() => '?').join(', ');
    const sql = `INSERT INTO ${this.table} (${keys.join(', ')}) VALUES (${placeholders})`;

    const result = this.db.prepare(sql).run(...keys.map((key) => data[key]));
    return this.findById(Number(result.lastInsertRowid));
  }

  update(where, data) {
    const keys = Object.keys(data);
    const setClause = keys.map((key) => `${key} = ?`).join(', ');
    const { clause, values: whereValues } = this._buildWhere(where);

    const sql = `UPDATE ${this.table} SET ${setClause} ${clause}`;
    const params = [...keys.map((key) => data[key]), ...whereValues];

    const result = this.db.prepare(sql).run(...params);
    return result.changes;
  }

  updateById(id, data) {
    return this.update({ id }, data);
  }

  delete(where) {
    const { clause, values } = this._buildWhere(where);
    const sql = `DELETE FROM ${this.table} ${clause}`;

    const result = this.db.prepare(sql).run(...values);
    return result.changes;
  }

  deleteById(id) {
    return this.delete({ id });
  }
}

module.exports = ModelClient;
