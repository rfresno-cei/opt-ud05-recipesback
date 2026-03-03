const {connectDB} = require('./db');
require('dotenv').config();

connectDB();

const app = require('./app');

app.listen(process.env.PORT, () => {
    console.log('Servidor arrancado');
})