const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
require('dotenv').config();

const app = express();

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Variable para reutilizar la conexión en entorno Serverless (Vercel)
let isConnected = false;

async function connectDB() {
  if (isConnected) return;
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    isConnected = true;
    console.log('✅ Conectado a MongoDB Atlas');
  } catch (error) {
    console.error('❌ Error al conectar a MongoDB:', error);
    throw error;
  }
}

// Esquema y modelo de Vehículo
const vehiculoSchema = new mongoose.Schema({
  placa: { type: String, required: true, uppercase: true, trim: true },
  conductor: { type: String, required: true, trim: true },
  telefono: { type: String, required: true, trim: true },
  fechaSoat: { type: String, required: true },
  foto: { type: String, default: '' }
}, {
  timestamps: true
});

const Vehiculo = mongoose.models.Vehiculo || mongoose.model('Vehiculo', vehiculoSchema);

// GET: Obtener todos los vehículos
app.get('/api/vehiculos', async (req, res) => {
  try {
    await connectDB();
    const data = await Vehiculo.find().sort({ createdAt: -1 });

    const vehiculos = data.map(item => ({
      id: item._id.toString(),
      placa: item.placa,
      conductor: item.conductor,
      telefono: item.telefono,
      fechaSoat: item.fechaSoat,
      foto: item.foto
    }));

    res.json(vehiculos);
  } catch (error) {
    console.error('Error GET MongoDB:', error);
    res.status(500).json({ error: 'Error al consultar la base de datos en MongoDB' });
  }
});

// POST: Crear un nuevo vehículo
app.post('/api/vehiculos', async (req, res) => {
  const { placa, conductor, telefono, fechaSoat, foto } = req.body;

  if (!placa || !conductor || !telefono || !fechaSoat) {
    return res.status(400).json({ error: 'Faltan campos obligatorios' });
  }

  try {
    await connectDB();
    const nuevoVehiculo = await Vehiculo.create({
      placa,
      conductor,
      telefono,
      fechaSoat,
      foto
    });

    res.status(201).json({
      message: 'Vehículo registrado exitosamente en MongoDB',
      id: nuevoVehiculo._id.toString()
    });
  } catch (error) {
    console.error('Error POST MongoDB:', error);
    res.status(500).json({ error: 'Error al guardar el registro en MongoDB' });
  }
});

// DELETE: Eliminar un vehículo por ID
app.delete('/api/vehiculos/:id', async (req, res) => {
  const { id } = req.params;

  try {
    await connectDB();
    const eliminado = await Vehiculo.findByIdAndDelete(id);

    if (!eliminado) {
      return res.status(404).json({ error: 'Vehículo no encontrado' });
    }

    res.json({ message: 'Vehículo eliminado correctamente de MongoDB' });
  } catch (error) {
    console.error('Error DELETE MongoDB:', error);
    res.status(500).json({ error: 'Error al eliminar el registro' });
  }
});

// Ejecución en local
if (process.env.NODE_ENV !== 'production') {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => {
    console.log(`🚀 Servidor ejecutándose en local: http://localhost:${PORT}`);
  });
}

module.exports = app;