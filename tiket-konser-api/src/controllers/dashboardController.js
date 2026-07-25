const db = require('../config/db');

// GET /api/dashboard  (admin)
const getDashboard = async (req, res) => {
  try {
    const [[{ total_events }]]    = await db.query('SELECT COUNT(*) AS total_events FROM events');
    const [[{ total_orders }]]    = await db.query('SELECT COUNT(*) AS total_orders FROM orders WHERE status = "paid"');
    const [[{ total_revenue }]]   = await db.query('SELECT COALESCE(SUM(amount), 0) AS total_revenue FROM payments WHERE status = "verified"');
    const [[{ total_customers }]] = await db.query('SELECT COUNT(*) AS total_customers FROM users WHERE role = "customer"');

    // Tiket terjual per event
    const [tickets_per_event] = await db.query(`
      SELECT e.title, COALESCE(SUM(tc.sold), 0) AS sold, COALESCE(SUM(tc.quota), 0) AS quota
      FROM events e
      LEFT JOIN ticket_categories tc ON tc.event_id = e.id
      GROUP BY e.id
      ORDER BY sold DESC
    `);

    // Pesanan terbaru
    const [recent_orders] = await db.query(`
      SELECT o.order_code, o.total_price, o.status, o.created_at,
             u.name AS customer_name, e.title AS event_title
      FROM orders o
      JOIN users u ON u.id = o.user_id
      JOIN events e ON e.id = o.event_id
      ORDER BY o.created_at DESC
      LIMIT 10
    `);

    res.json({
      success: true,
      data: {
        summary: { total_events, total_orders, total_revenue, total_customers },
        tickets_per_event,
        recent_orders,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { getDashboard };
