// require('dotenv').config({ quiet: true });
if (process.env.NODE_ENV !== "production") {
    require('dotenv').config();
}

const express = require('express');
const path = require('path');
const mongoose = require('mongoose');
const ejsMate = require('ejs-mate');
const session = require('express-session');
const flash = require('connect-flash');
const ExpressError = require('./utils/ExpressError');
const methodOverride = require('method-override');
const passport = require('passport');
const LocalStrategy = require('passport-local');
const User = require('./models/user');
const Comment = require('./models/comment');
const Project = require('./models/project');
const Token = require('./models/token');

const mongoSanitize = require('express-mongo-sanitize');
const helmet = require('helmet');

const userRoutes = require('./routes/users');
const forgotPasswordRoutes = require('./routes/passwordReset');
const projectRoutes = require('./routes/projects');
const commentRoutes = require('./routes/comments');

const MongoStore = require('connect-mongo'); // const MongoStore = require('connect-mongo').default;

// Production DB URL or Development DB URL:
// const dbUrl = 'mongodb://127.0.0.1:27017/mmapp'; // process.env.DB_URL || const dbUrl = 'mongodb://localhost:27017/mmapp';
const dbUrl = process.env.DB_URL || 'mongodb://127.0.0.1:27017/mmapp';

mongoose.set('strictQuery', true);
// mongoose.set('strictQuery', false);
mongoose.connect(dbUrl)
// mongoose.connect('mongodb://27017:27017/mmapp');
.then(() => {
        console.log("Connection OPEN!!!")
    })
    .catch(err => {
        console.log("Oh NOO Error")
    });

const db = mongoose.connection;
db.on("error", console.error.bind(console, "connection error:"));
db.once("open", () => {
    console.log("Database connected");
});

const app = express();

app.engine('ejs', ejsMate)
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'))

app.use(express.urlencoded({ extended: true }));
app.use(methodOverride('_method'));
app.use(express.static(path.join(__dirname, 'public')))
app.use(mongoSanitize({
    replaceWith: '_'
}))

//Production Secret or Development Secret:
const secret = process.env.SECRET || 'thisshouldbeabettersecret!';

const store = MongoStore.create({
    mongoUrl: dbUrl,
    touchAfter: 24 * 60 * 60,
    crypto: {
        secret: process.env.SECRET || 'thisshouldbeasecret!'
    }
});

store.on("error", function (e) {
    console.log("SESSION STORE ERROR", e)
})


const sessionConfig = {
    store,
    name: 'session',
    secret,
    resave: false,
    saveUninitialized: true,
    cookie: {
        httpOnly: true,
        // secure: true,
        expires: Date.now() + 1000 * 60 * 60 * 24 * 7,
        maxAge: 1000 * 60 * 60 * 24 * 7
    }
}

app.use(session(sessionConfig))
app.use(flash());
app.use(helmet());


const scriptSrcUrls = [
    "https://stackpath.bootstrapcdn.com/",
    "https://cdn.jsdelivr.net",
    "https://cdnjs.cloudflare.com/",
    "https://kit.fontawesome.com/",
];
const styleSrcUrls = [
    "https://stackpath.bootstrapcdn.com/",
    "https://cdn.jsdelivr.net/",
    "https://fonts.googleapis.com/",
    "https://kit-free.fontawesome.com/",
    "https://use.fontawesome.com/",
];
const connectSrcUrls = [
    "https://api.mapbox.com/",
    "https://a.tiles.mapbox.com/",
    "https://b.tiles.mapbox.com/",
    "https://events.mapbox.com/",
];
const fontSrcUrls = [];
app.use(
    helmet.contentSecurityPolicy({
        directives: {
            defaultSrc: [],
            connectSrc: ["'self'", ...connectSrcUrls],
            scriptSrc: ["'unsafe-inline'", "'self'", ...scriptSrcUrls],
            styleSrc: ["'self'", "'unsafe-inline'", ...styleSrcUrls],
            workerSrc: ["'self'", "blob:"],
            objectSrc: [],
            imgSrc: [
                "'self'",
                "blob:",
                "data:",
                "https://res.cloudinary.com/specterdev/", //SHOULD MATCH YOUR CLOUDINARY ACCOUNT! 
                "https://images.unsplash.com/",
            ],
            fontSrc: ["'self'", ...fontSrcUrls],
        },
    })
);

app.use(passport.initialize());
app.use(passport.session());
passport.use(new LocalStrategy(User.authenticate()));

passport.serializeUser(User.serializeUser());
passport.deserializeUser(User.deserializeUser());

app.use((req, res, next) => {
    if (!['/login', '/register', '/'].includes(req.originalUrl)) {
        req.session.previousReturnTo = req.session.returnTo; // store the previous url
        req.session.returnTo = req.originalUrl; // assign a new url
    }
    res.locals.currentUser = req.user || null;
    res.locals.success = req.flash('success');
    res.locals.error = req.flash('error');
    next();
})

app.use('/', userRoutes)
app.use('/projects', projectRoutes)
app.use('/projects/:id/comments', commentRoutes)

app.get('/forgot-password', forgotPasswordRoutes)

app.post('/forgot-password', forgotPasswordRoutes)

app.get('/reset-password/:userId/:token', forgotPasswordRoutes)

app.post('/reset-password', forgotPasswordRoutes)

app.get('/', (req, res) => {
    res.render('home')
});


// app.all is for every request, * is the path
app.all('/{*any}', (req, res, next) => {
    req.session.returnTo = req.session.previousReturnTo;
    console.log('Previous returnTo reset to:', req.session.returnTo)
    next(new ExpressError('Error 404! Page Not Found!', 404))
})


const port = process.env.PORT || 3000;
app.listen(port, () => {
    console.log(`Serving on port ${port}`)
})