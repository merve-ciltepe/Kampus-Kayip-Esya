const session = require("express-session");
const SequelizeStore = require("connect-session-sequelize")(session.Store);
const db = require("../data/db");

module.exports = session({
   
    secret: process.env.SESSION_SECRET,

    resave: false,

  
    saveUninitialized: false,

    store: new SequelizeStore({ db: db }),

    cookie: {
        httpOnly: true,

        sameSite: "lax",

        
        secure: false

       
    }
});
