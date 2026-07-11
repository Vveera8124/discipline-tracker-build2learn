const express = require('express');
const { initDatabase } = require('./db/init');

const app = express();
const port = 3000;

initDatabase();

app.get('/', (req, res) => {
    return res.send('Hello World');
});

app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
});
