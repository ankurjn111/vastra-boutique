const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const User = require('../models/User');
passport.use(new GoogleStrategy({
  clientID: process.env.GOOGLE_CLIENT_ID,
  clientSecret: process.env.GOOGLE_CLIENT_SECRET,
  callbackURL: process.env.GOOGLE_CALLBACK_URL,
}, async (accessToken, refreshToken, profile, done) => {
  try {
    const email = profile.emails?.[0]?.value?.trim().toLowerCase();
    if (!profile.id || !email) return done(null, false);
    let user = await User.findOne({ googleId: profile.id });
    if (!user) user = await User.create({ googleId: profile.id, name: profile.displayName || email, email });
    if (email === String(process.env.ADMIN_EMAIL || '').trim().toLowerCase() && user.role !== 'admin') {
      user.role = 'admin'; await user.save();
    }
    return done(null, user);
  } catch (error) { return done(error); }
}));
passport.serializeUser((user, done) => done(null, user.id));
passport.deserializeUser(async (id, done) => {
  try { done(null, await User.findById(id)); } catch (error) { done(error); }
});
module.exports = passport;
