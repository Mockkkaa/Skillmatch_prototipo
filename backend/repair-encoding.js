// Ejecutar desde backend con node repair-encoding.js. Añadir --apply para guardar.
const pool = require('./src/config/database');
const { escapeId } = require('mysql2');

// Bytes UTF-8 que la consola de Windows interpretó como CP850.
const replacements = {
  "├í": "á",
  "├®": "é",
  "├¡": "í",
  "├│": "ó",
  "├║": "ú",
  "├ü": "Á",
  "├ë": "É",
  "├ì": "Í",
  "├ô": "Ó",
  "├Ü": "Ú",
  "├▒": "ñ",
  "├æ": "Ñ",
  "├╝": "ü",
  "├£": "Ü",
  "┬┐": "¿",
  "┬í": "¡"
};
const pattern = new RegExp(Object.keys(replacements).join('|'), 'g');
const apply = process.argv.includes('--apply');

async function repair() {
  const db = await pool.getConnection();
  try {
    await db.beginTransaction();
    const [columns] = await db.query(`
      SELECT TABLE_NAME AS tbl, COLUMN_NAME AS col,
        EXISTS (SELECT 1 FROM information_schema.columns u
                WHERE u.TABLE_SCHEMA = DATABASE() AND u.TABLE_NAME = c.TABLE_NAME
                  AND u.COLUMN_NAME = 'updated_at') AS hasTimestamp
      FROM information_schema.columns c
      WHERE TABLE_SCHEMA = DATABASE()
        AND DATA_TYPE IN ('varchar','char','text','mediumtext','longtext')
        AND COLUMN_NAME NOT IN ('contrasena','token')
    `);
    let count = 0;
    for (const { tbl, col, hasTimestamp } of columns) {
      const table = escapeId(tbl);
      const field = escapeId(col);
      const [rows] = await db.query(
        'SELECT id, ' + field + ' AS original FROM ' + table +
        ' WHERE ' + field + " LIKE '%├%' OR " + field + " LIKE '%┬%'" +
        (apply ? ' FOR UPDATE' : '')
      );
      for (const { id, original } of rows) {
        const fixed = original.replace(pattern, key => replacements[key]);
        if (fixed === original) continue;
        count++;
        if (apply) {
          const [result] = await db.query(
            'UPDATE ' + table + ' SET ' + field + ' = ?' +
            (hasTimestamp ? ', updated_at = updated_at' : '') +
            ' WHERE id = ? AND BINARY ' + field + ' = ?',
            [fixed, id, original]
          );
          if (result.affectedRows !== 1 || result.warningStatus) throw Error(tbl + '.' + col);
        }
      }
    }
    if (apply) await db.commit();
    else await db.rollback();
    console.log(apply ? 'Campos corregidos' : 'Campos por corregir', count);
  } catch (error) {
    await db.rollback();
    throw error;
  } finally {
    db.release();
  }
}

repair().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
}).finally(() => pool.end());
