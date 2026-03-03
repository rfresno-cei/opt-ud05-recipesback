const express = require('express');
const app = express();
const Recipe = require('./models/Recipe');

app.use(express.json());
app.use(express.urlencoded());

app.get('/api/recipes', async (req, res) => {
    const resultado = await Recipe.find({ user: req.user.sub });
    res.send(resultado);
})

app.post('/api/recipes', async (req, res) => {
    const c = req.body;
    try {
        const resultado = await Recipe.create({ ...c, user: req.user.sub });
        res.status(201).send(resultado);
    } catch (err) {
        if (err.name == 'ValidationError') res.status(400).send(err.message);
    }
})

app.put('/api/recipes/:id', async (req, res) => {
    try {
        const resultado = await Recipe.findOneAndUpdate({ _id: req.params.id, user: req.user.sub }, {...req.body, $inc: {'__v': 1}}, {runValidators: true});
        if (!resultado) return res.sendStatus(404);
        res.sendStatus(204);
    } catch (err) {
        if (err.name == 'ValidationError') res.status(400).send(err.message);
    }
})

app.delete('/api/recipes/:id', async (req, res) => {
    const resultado = await Recipe.findOneAndDelete({ _id: req.params.id, user: req.user.sub });
    if (!resultado) return res.sendStatus(404);
    res.sendStatus(204);
})

module.exports = app;