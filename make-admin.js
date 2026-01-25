// Quick script to make users admin
const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./users.db');

// Emails to make admin
const adminEmails = [
  'Shimul23@gmail.com',
  'admin@example.com'
];

console.log('Making users admin...\n');

adminEmails.forEach(email => {
  db.run(
    'UPDATE users SET role = ? WHERE email = ?',
    ['admin', email],
    function(err) {
      if (err) {
        console.error(`Error updating ${email}:`, err.message);
      } else if (this.changes > 0) {
        console.log(`✓ ${email} is now an admin!`);
      } else {
        console.log(`✗ ${email} not found in database`);
      }
    }
  );
});

// Show all users after 1 second
setTimeout(() => {
  console.log('\nAll users:');
  db.all('SELECT id, name, email, role FROM users', [], (err, rows) => {
    if (err) {
      console.error(err.message);
    } else {
      console.table(rows);
    }
    db.close();
    console.log('\n✓ Done! Please logout and login again in the browser.');
  });
}, 1000);
