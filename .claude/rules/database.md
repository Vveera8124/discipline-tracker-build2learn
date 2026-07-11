# Database Conventions

When adding or changing database tables, always do both:

## 1. Create a migration

Add a numbered SQL file in `backend/db/migrations/`:

```
backend/db/migrations/002_add_tasks.sql
```

- Use the next sequential number prefix (`001_`, `002_`, etc.)
- One concern per migration file
- Run with `npm run migrate` from `backend/`

## 2. Register a model client

Add the table to `backend/models/client.js`:

```javascript
const tasks = new ModelClient(db, 'tasks');

module.exports = {
  // ...existing models
  tasks,
};
```

Use the client API (`find`, `findOne`, `findById`, `create`, `update`, `delete`) — do not write raw SQL in routes or controllers.
