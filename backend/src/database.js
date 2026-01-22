/**
 * SQLite Database Module (using sql.js)
 */

const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

let db = null;
let SQL = null;

const DB_PATH = process.env.DATABASE_PATH || './data/database.sqlite';

/**
 * Initialize database and create tables
 */
async function initialize() {
  SQL = await initSqlJs();

  // Ensure data directory exists
  const dataDir = path.dirname(DB_PATH);
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  // Load existing database or create new one
  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }

  // Create tables
  db.run(`
    CREATE TABLE IF NOT EXISTS commodities (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      commodity_id TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      price REAL,
      original_price REAL,
      image_url TEXT,
      detail_url TEXT,
      category TEXT,
      tags TEXT,
      sales_count INTEGER DEFAULT 0,
      status TEXT DEFAULT 'pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS rewrites (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      commodity_id INTEGER NOT NULL,
      original_title TEXT,
      rewritten_title TEXT,
      original_desc TEXT,
      rewritten_desc TEXT,
      hashtags TEXT,
      tips TEXT,
      image_prompts TEXT,
      status TEXT DEFAULT 'draft',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (commodity_id) REFERENCES commodities(id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS publish_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      commodity_id INTEGER NOT NULL,
      rewrite_id INTEGER,
      note_id TEXT,
      publish_url TEXT,
      status TEXT DEFAULT 'pending',
      error_message TEXT,
      browser_context TEXT,
      published_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (commodity_id) REFERENCES commodities(id),
      FOREIGN KEY (rewrite_id) REFERENCES rewrites(id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS config (
      key TEXT PRIMARY KEY,
      value TEXT,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS task_queue (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      task_type TEXT NOT NULL,
      commodity_id INTEGER,
      status TEXT DEFAULT 'pending',
      priority INTEGER DEFAULT 0,
      error_message TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      started_at DATETIME,
      completed_at DATETIME
    )
  `);

  // Save database
  saveDatabase();

  console.log('✅ Database initialized successfully');
  return db;
}

/**
 * Save database to file
 */
function saveDatabase() {
  if (db) {
    const data = db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(DB_PATH, buffer);
  }
}

/**
 * Get database instance
 */
function getDb() {
  if (!db) {
    throw new Error('Database not initialized. Call initialize() first.');
  }
  return db;
}

/**
 * Close database connection
 */
async function close() {
  if (db) {
    saveDatabase();
    db.close();
    db = null;
    console.log('✅ Database connection closed');
  }
}

/**
 * Helper function to execute query and return all results
 */
function queryAll(sql, params = []) {
  const stmt = db.prepare(sql);
  if (params.length > 0) {
    stmt.bind(params);
  }
  
  const results = [];
  while (stmt.step()) {
    results.push(stmt.getAsObject());
  }
  stmt.free();
  return results;
}

/**
 * Helper function to execute query and return single result
 */
function queryOne(sql, params = []) {
  const results = queryAll(sql, params);
  return results.length > 0 ? results[0] : null;
}

/**
 * Helper function to execute insert/update/delete
 */
function execute(sql, params = []) {
  db.run(sql, params);
  saveDatabase();
  return {
    lastInsertRowid: db.exec("SELECT last_insert_rowid()")[0]?.values[0]?.[0] || 0,
    changes: db.getRowsModified()
  };
}

/**
 * Database operations for commodities
 */
const commodityDb = {
  create(commodity) {
    return execute(
      `INSERT OR REPLACE INTO commodities 
      (commodity_id, title, description, price, original_price, image_url, detail_url, category, tags, sales_count, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        commodity.commodityId,
        commodity.title,
        commodity.description,
        commodity.price,
        commodity.originalPrice,
        commodity.imageUrl,
        commodity.detailUrl,
        commodity.category,
        commodity.tags,
        commodity.salesCount || 0,
        commodity.status || 'pending'
      ]
    );
  },

  getAll(options = {}) {
    const { status, category, limit = 100, offset = 0 } = options;
    
    let sql = 'SELECT * FROM commodities';
    const params = [];
    const conditions = [];

    if (status) {
      conditions.push('status = ?');
      params.push(status);
    }

    if (category) {
      conditions.push('category = ?');
      params.push(category);
    }

    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ');
    }

    sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);

    return queryAll(sql, params);
  },

  getById(id) {
    return queryOne('SELECT * FROM commodities WHERE id = ?', [id]);
  },

  getByCommodityId(commodityId) {
    return queryOne('SELECT * FROM commodities WHERE commodity_id = ?', [commodityId]);
  },

  updateStatus(id, status) {
    return execute(
      `UPDATE commodities SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [status, id]
    );
  },

  delete(id) {
    return execute('DELETE FROM commodities WHERE id = ?', [id]);
  },

  count(options = {}) {
    const { status, category } = options;
    let sql = 'SELECT COUNT(*) as count FROM commodities';
    const params = [];
    const conditions = [];

    if (status) {
      conditions.push('status = ?');
      params.push(status);
    }

    if (category) {
      conditions.push('category = ?');
      params.push(category);
    }

    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ');
    }

    const result = queryOne(sql, params);
    return result?.count || 0;
  }
};

/**
 * Database operations for rewrites
 */
const rewriteDb = {
  create(rewrite) {
    return execute(
      `INSERT INTO rewrites 
      (commodity_id, original_title, rewritten_title, original_desc, rewritten_desc, hashtags, tips, image_prompts, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        rewrite.commodityId,
        rewrite.originalTitle,
        rewrite.rewrittenTitle,
        rewrite.originalDesc,
        rewrite.rewrittenDesc,
        rewrite.hashtags,
        rewrite.tips,
        rewrite.imagePrompts,
        rewrite.status || 'draft'
      ]
    );
  },

  getById(id) {
    return queryOne(
      `SELECT r.*, c.title as commodity_title, c.image_url, c.price 
      FROM rewrites r
      JOIN commodities c ON r.commodity_id = c.id
      WHERE r.id = ?`,
      [id]
    );
  },

  getByCommodityId(commodityId) {
    return queryAll('SELECT * FROM rewrites WHERE commodity_id = ? ORDER BY created_at DESC', [commodityId]);
  },

  getLatestByCommodityId(commodityId) {
    return queryOne(
      `SELECT * FROM rewrites WHERE commodity_id = ? ORDER BY created_at DESC LIMIT 1`,
      [commodityId]
    );
  },

  update(id, data) {
    const fields = [];
    const values = [];

    Object.keys(data).forEach(key => {
      if (['original_title', 'rewritten_title', 'original_desc', 'rewritten_desc', 
           'hashtags', 'tips', 'image_prompts', 'status'].includes(key)) {
        fields.push(`${key} = ?`);
        values.push(data[key]);
      }
    });

    if (fields.length === 0) return null;

    values.push(id);
    return execute(`UPDATE rewrites SET ${fields.join(', ')} WHERE id = ?`, values);
  },

  delete(id) {
    return execute('DELETE FROM rewrites WHERE id = ?', [id]);
  }
};

/**
 * Database operations for publish records
 */
const publishDb = {
  create(record) {
    return execute(
      `INSERT INTO publish_records 
      (commodity_id, rewrite_id, note_id, publish_url, status, browser_context)
      VALUES (?, ?, ?, ?, ?, ?)`,
      [
        record.commodityId,
        record.rewriteId,
        record.noteId,
        record.publishUrl,
        record.status || 'pending',
        record.browserContext
      ]
    );
  },

  getById(id) {
    return queryOne(
      `SELECT p.*, c.title as commodity_title, r.rewritten_title
      FROM publish_records p
      JOIN commodities c ON p.commodity_id = c.id
      LEFT JOIN rewrites r ON p.rewrite_id = r.id
      WHERE p.id = ?`,
      [id]
    );
  },

  getAll(options = {}) {
    const { status, limit = 100, offset = 0 } = options;
    
    let sql = `SELECT p.*, c.title as commodity_title, r.rewritten_title
      FROM publish_records p
      JOIN commodities c ON p.commodity_id = c.id
      LEFT JOIN rewrites r ON p.rewrite_id = r.id`;
    const params = [];
    
    if (status) {
      sql += ' WHERE p.status = ?';
      params.push(status);
    }
    
    sql += ' ORDER BY p.created_at DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);

    return queryAll(sql, params);
  },

  updateStatus(id, status, errorMessage = null) {
    return execute(
      `UPDATE publish_records 
      SET status = ?, error_message = ?,
          published_at = CASE WHEN ? = 'completed' THEN CURRENT_TIMESTAMP ELSE published_at END
      WHERE id = ?`,
      [status, errorMessage, status, id]
    );
  },
  
  markStarted(id) {
    return execute(
      `UPDATE publish_records SET status = 'processing', started_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [id]
    );
  },
  
  markCompleted(id, errorMessage = null) {
    return execute(
      `UPDATE publish_records 
      SET status = ?, error_message = ?, completed_at = CURRENT_TIMESTAMP 
      WHERE id = ?`,
      [errorMessage ? 'failed' : 'completed', errorMessage, id]
    );
  }
};

/**
 * Database operations for config
 */
const configDb = {
  get(key) {
    const result = queryOne('SELECT value FROM config WHERE key = ?', [key]);
    return result ? JSON.parse(result.value) : null;
  },

  set(key, value) {
    return execute(
      `INSERT OR REPLACE INTO config (key, value, updated_at)
      VALUES (?, ?, CURRENT_TIMESTAMP)`,
      [key, JSON.stringify(value)]
    );
  },

  getAll() {
    const rows = queryAll('SELECT * FROM config');
    const config = {};
    rows.forEach(row => {
      config[row.key] = JSON.parse(row.value);
    });
    return config;
  }
};

/**
 * Database operations for task queue
 */
const taskDb = {
  enqueue(task) {
    return execute(
      `INSERT INTO task_queue (task_type, commodity_id, priority)
      VALUES (?, ?, ?)`,
      [task.taskType, task.commodityId, task.priority || 0]
    );
  },

  dequeue() {
    return queryOne(
      `SELECT * FROM task_queue 
      WHERE status = 'pending' 
      ORDER BY priority DESC, created_at ASC 
      LIMIT 1`
    );
  },

  markStarted(id) {
    return execute(
      `UPDATE task_queue SET status = 'processing', started_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [id]
    );
  },

  markCompleted(id, errorMessage = null) {
    return execute(
      `UPDATE task_queue SET status = ?, error_message = ?, completed_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [errorMessage ? 'failed' : 'completed', errorMessage, id]
    );
  },

  getPendingCount() {
    const result = queryOne("SELECT COUNT(*) as count FROM task_queue WHERE status = 'pending'");
    return result?.count || 0;
  }
};

module.exports = {
  initialize,
  getDb,
  close,
  queryAll,
  queryOne,
  execute,
  commodity: commodityDb,
  rewrite: rewriteDb,
  publish: publishDb,
  config: configDb,
  task: taskDb
};
