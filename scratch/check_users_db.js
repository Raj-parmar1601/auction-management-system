const mongoose = require('mongoose');

async function checkUsers() {
  await mongoose.connect('mongodb://127.0.0.1:27017/auctiontrust');
  const User = mongoose.model('User', new mongoose.Schema({ name: String, email: String, role: String }));
  const users = await User.find({}).select('name email role');
  console.log('Users in DB:', users);
  await mongoose.disconnect();
}

checkUsers();
