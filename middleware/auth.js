const { verifyAccessToken } = require('../utils/jwt');

function authenticate(req, res, next) {
    const header = req.headers.authorization;
    console.log(header);
    const token = header.split(' ')[1];
    try {
        req.user = verifyAccessToken(token);
        next();
    } catch {
        return res.status(401).json({message: 'Token no válido'})
    }
}

function hasRole(...roles) {
    return (req, res, next) => {
        const userRoles = req.user?.roles ?? [];
        if (roles.some(r => userRoles.includes(r))) {
            next();
        } else {
            return res.status(403).json({message: 'Sin permisos'});
        }
    }
}

module.exports = {authenticate, hasRole};