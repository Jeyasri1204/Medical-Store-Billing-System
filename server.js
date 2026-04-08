const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();
app.use(express.json());
app.use(cors());

// 1. MongoDB Connection
mongoose.connect('mongodb://localhost:27017/medical_store')
    .then(() => console.log("✅ MongoDB Connected!"))
    .catch(err => console.error("❌ DB Error:", err));

// 2. Medicine Schema
const Medicine = mongoose.model('Medicine', new mongoose.Schema({
    name: String, price: Number, quantity: Number, description: String
}));

// 3. Sales Schema (To store history with Date & Time)
const Sale = mongoose.model('Sale', new mongoose.Schema({
    medName: String,
    qty: Number,
    totalPrice: Number,
    date: { type: Date, default: Date.now } 
}));

// 🛡️ LOGIN CREDENTIALS
const adminUser = { user: "jeyasri", pass: "123" };

app.post('/login', (req, res) => {
    const { user, pass } = req.body;
    if (user === adminUser.user && pass === adminUser.pass) {
        res.json({ success: true });
    } else {
        res.status(401).json({ success: false, message: "Invalid Credentials!" });
    }
});

// --- APIs ---
app.post('/add-medicine', async (req, res) => {
    const newMed = new Medicine(req.body);
    await newMed.save();
    res.status(201).json(newMed);
});

app.get('/all-medicines', async (req, res) => {
    const meds = await Medicine.find();
    res.json(meds);
});

app.post('/bill', async (req, res) => {
    const { id, qty } = req.body;
    try {
        const med = await Medicine.findById(id);
        if (!med || med.quantity < qty) return res.status(400).json({ error: "Out of Stock!" });
        
        med.quantity -= Number(qty);
        await med.save();

        // ✨ Save to Sales History
        const newSale = new Sale({
            medName: med.name,
            qty: qty,
            totalPrice: med.price * qty
        });
        await newSale.save();

        res.json({ 
            total: med.price * qty, 
            name: med.name, 
            price: med.price, 
            qty: qty, 
            left: med.quantity, 
            desc: med.description 
        });
    } catch (e) { res.status(400).send(e); }
});

app.get('/sales-history', async (req, res) => {
    const sales = await Sale.find().sort({ date: -1 });
    res.json(sales);
});

app.listen(3000, () => console.log("🚀 Server: http://localhost:3000"));