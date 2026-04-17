const express = require('express');
const app = express();
const Recipe = require('./models/Recipe');
const User = require('./models/User');
const { generateTokens, generateGoogleTokens, verifyRefreshToken, verifyAccessToken } = require('./utils/jwt');
const { authenticate, hasRole } = require('./middleware/auth');
const cors = require('cors');
const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;

app.use(express.json());
app.use(express.urlencoded());
app.use(cors({
    origin: ['https://mifrontend.com', 'http://localhost:5173']
}));
app.use(passport.initialize());

passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_SECRET_ID,
    callbackURL: "/auth/google/callback"
}, async (accessToken, refreshToken, profile, done) => {
    try {
        const user = {
            googleId: profile.id,
            email: profile.emails?.[0]?.value,
            name: profile.displayName,
            picture: profile.photos?.[0]?.value,
            provider: 'google'
        };
        return done(null, user);
    } catch (err) {
        return done(err, null);
    }
}))

app.get('/auth/google', passport.authenticate('google', {scope: ['profile', 'email']}));

app.get('/auth/google/callback', passport.authenticate('google', {session: false, failureRedirect: '/api/login'}),
async (req, res) => {
    const user = req.user;
    res.send(generateGoogleTokens(user));
})

app.get('/pruebacors', (req, res) => {
    res.json({message: 'hola'});
})

let comments = [];

function escapeHtml(html) {
    return html.replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

app.post('/publish', (req, res) => {
    const text = req.body.text;
    comments.push(escapeHtml(text));
    res.json({comments});
})

app.get('/comments', (req, res) => {
    const list = comments.map(c => `<li>${c}</li>`).join(' ');
    res.send(`
        <html>
        <body>
        <ul>${list}</ul>
        </body>
        </html>
        `);
})

app.get('/search', (req, res) => {
    const query = escapeHtml(req.query.q) || '';
    res.send(`
        <html>
        <body>
        <p>Los resultados para la búsqueda ${query} son...</p>
        </body>
        </html>
        `)
})

app.post('/api/register', async (req, res) => {
    try {
        const resultado = await User.create(req.body);
        res.status(201).send({username: resultado.username, email: resultado.email});
    } catch (err) {
        console.log(err);
        if (err.name == 'ValidationError') res.status(400).send(err.message)
    }
})

app.get('/api/check', async (req, res) => {
    const data = await User.find();
    res.send(data);
})

app.post('/api/login', async (req, res) => {
    const {username, password} = req.body;
    const user = await User.findOne({username: username});
    if (!user || !(await user.comparePassword(password))) return res.status(401).send({message: 'Credenciales icorrectas'});
    return res.json(generateTokens(user));
})

app.post('/api/refresh', async (req, res) => {
    const {refresh} = req.body;
    if (!refresh) return res.status(400).send({message: 'Token requerido'});
    try {
        const data = verifyRefreshToken(refresh);
        const user = await User.findById(data.sub);
        if (!user) return res.status(404).json({message: 'Usuario no encontrado'});
        return res.json(generateTokens(user));
    } catch {
        return res.status(401).send({message: 'Token inválido'});
    }
})

app.use('/api/recipes', authenticate);

app.get('/api/recipes', async (req, res) => {
    const resultado = await Recipe.find({ user: req.user.sub });
    res.send(resultado);
})

app.post('/api/recipes', hasRole('staff'), async (req, res) => {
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