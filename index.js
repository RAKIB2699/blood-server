require('dotenv').config();
const express = require('express');
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const cors = require('cors');

const app = express();
const port = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB URI
const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.aekf2wv.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

// MongoDB client
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});

async function run() {
  try {
    await client.connect();

    const bloodCollection = client.db('bloodDB').collection('blood');
    const donationCollection = client.db('bloodDB').collection('donationRequests');

    // 👤 Get all users (needed for admin, volunteers list, etc.)
    app.get('/users', async (req, res) => {
      
        const users = await bloodCollection.find().toArray();
        res.send(users);
     
    });

    //  Get user by email
    app.get('/users/:email', async (req, res) => {
      try {
        const email = req.params.email;
        const user = await bloodCollection.findOne({ email });
        if (!user) return res.status(404).send({ error: true, message: 'User not found' });
        res.send(user);
      } catch (error) {
        res.status(500).send({ error: true, message: 'Error fetching user' });
      }
    });

    //my donation request
    app.get('/donation-requests', async (req, res) => {
      const email = req.query.email;
      const result = await donationCollection.find({ requesterEmail: email }).toArray();
      res.send(result);
    });


    //for admin
    app.get('/stats/total-donors', async (req, res) => {
      const count = await bloodCollection.countDocuments({ role: 'donor' });
      res.send({ total: count });
    });

    app.get('/api/stats/total-funds', async (req, res) => {
      const result = await fundsCollection.aggregate([
        { $group: { _id: null, total: { $sum: "$amount" } } }
      ]).toArray();
      const total = result[0]?.total || 0;
      res.send({ total });
    });

    //for admin all user page

    // PATCH user status
    app.patch('/users/:id/status', async (req, res) => {
      const id = req.params.id;
      const { status } = req.body;
      const result = await bloodCollection.updateOne(
        { _id: new ObjectId(id) },
        { $set: { status } }
      );
      res.send(result);
    });

    // PATCH user role
    app.patch('/users/:id/role', async (req, res) => {
      const id = req.params.id;
      const { role } = req.body;
      const update = {
        $set:{
          role,
        }
      }
      const query = {_id: new ObjectId(id)}
      const result = await bloodCollection.updateOne(query,update);
      console.log('volun', result);
      res.send(result);
    });

    //admin blood donation request
    app.get('/all-blood-request', async(req, res)=>{
      const result = await donationCollection.find().toArray()
      res.send(result)
    })


    app.get('/stats/total-donation-requests', async (req, res) => {
      const count = await donationCollection.estimatedDocumentCount();
      res.send({ total: count });
    });





    //  Update user by email
    app.put('/users/:email', async (req, res) => {
      try {
        const email = req.params.email;
        const updateData = req.body;

        const result = await bloodCollection.updateOne(
          { email },
          { $set: updateData }
        );

        res.send(result);
      } catch (error) {
        res.status(500).send({ error: true, message: 'Failed to update user' });
      }
    });

    //  Get donors by filters (bloodGroup, districtId, upazila)
    app.get('/blood', async (req, res) => {
      try {
        const { bloodGroup, districtId, upazila } = req.query;
        const query = {
          role: "donor",
          status: "active",
        };
        if (bloodGroup) query.bloodGroup = bloodGroup;
        if (districtId) query.districtId = districtId;
        if (upazila) query.upazila = upazila;

        const result = await bloodCollection.find(query).toArray();
        res.send(result);
      } catch (error) {
        res.status(500).send({ error: true, message: 'Failed to fetch donors' });
      }
    });

    //  Get user role and status
    app.get('/get-user-role', async (req, res) => {
      try {
        const email = req.query.email;
        if (!email) return res.status(400).send({ error: true, message: 'Email is required' });

        const user = await bloodCollection.findOne({ email });
        if (!user) return res.status(404).send({ error: true, message: 'User not found' });

        res.send({ role: user.role, status: user.status });
      } catch (error) {
        res.status(500).send({ error: true, message: 'Failed to fetch user role' });
      }
    });

    // GET donation requests by email
    app.get('/donation-requests', async (req, res) => {
      const { email } = req.query;
      const query = email ? { requesterEmail: email } : {};
      const requests = await donationRequestCollection.find(query).toArray();
      res.send(requests);
    });

    //  Add a new user (donor/volunteer/admin)
    app.post('/blood', async (req, res) => {
      try {
        const newUser = req.body;
        const result = await bloodCollection.insertOne(newUser);
        res.send(result);
      } catch (error) {
        res.status(500).send({ error: true, message: 'Failed to add user' });
      }
    });
    //  donation-request
    app.post('/donation-requests', async (req, res) => {
      const data = req.body;
      const result = await donationCollection.insertOne(data);
      res.send(result);
    });


    // Ping MongoDB to confirm connection
    await client.db("admin").command({ ping: 1 });
    console.log(" Successfully connected to MongoDB!");

  } finally {
    // Do not close the client to keep the connection alive on server
  }
}
run().catch(console.dir);

// Root route
app.get('/', (req, res) => {
  res.send('🩸 Blood Donation App Backend is Running');
});

// Start the server
app.listen(port, () => {
  console.log(`🚀 Server running on port ${port}`);
});
