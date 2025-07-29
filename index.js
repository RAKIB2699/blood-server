require('dotenv').config()
const express = require('express');
const { MongoClient, ServerApiVersion } = require('mongodb');
const cors = require('cors');
const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());



const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.aekf2wv.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;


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

    app.get('/blood', async (req, res) => {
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
    });

    app.get('/get-user-role', async (req, res) => {
      console.log("Query params received:", req.query);  // debug line

      const email = req.query.email;
      if (!email) {
        return res.status(400).send({ error: true, message: "Email is required" });
      }

      const user = await bloodCollection.findOne({ email: email });
      if (!user) {
        return res.status(404).send({ error: true, message: "User not found" });
      }

      res.send({ role: user.role, status: user.status });
    });




    // app.get('/request', async (req, res) => {
    //   const status = req.query.status;
    //   const query = status ? { status } : {};
    //   const result = await donationCollection.find(query).toArray();
    //   res.send(result);
    // });

    app.post('/blood', async (req, res) => {
      const newDonor = req.body;
      const result = await bloodCollection.insertOne(newDonor);
      res.send(result);
    });


    await client.db("admin").command({ ping: 1 });
    console.log("Pinged your deployment. You successfully connected to MongoDB!");
  } finally {

    // await client.close();
  }
}
run().catch(console.dir);




app.get('/', (req, res) => {
  res.send('hellooooo')
})

app.listen(port, () => {
  console.log(`server running on port ${port}`);
})