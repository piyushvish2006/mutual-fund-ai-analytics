require("dotenv").config();

const express = require("express");
const cors = require("cors");
const { DBSQLClient } = require("@databricks/sql");
const app = express();
app.use(cors());
app.use(express.json());

app.use(express.json());


// =====================================================
// DATABRICKS CLIENT
// =====================================================

const databricksClient = new DBSQLClient();


// =====================================================
// CONNECT TO DATABRICKS
// =====================================================

async function connectToDatabricks() {
  try {
    await databricksClient.connect({
      host: process.env.DATABRICKS_SERVER_HOSTNAME,
      path: process.env.DATABRICKS_HTTP_PATH,
      token: process.env.DATABRICKS_TOKEN
    });

    console.log("Connected to Databricks successfully!");

  } catch (error) {
    console.error("Databricks connection failed:");
    console.error(error);
  }
}


// =====================================================
// HOME
// =====================================================

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Mutual Fund API is running"
  });
});


// =====================================================
// TEST API
// =====================================================

app.get("/api/test", (req, res) => {
  res.json({
    success: true,
    message: "API is working"
  });
});


// =====================================================
// CLIENT PORTFOLIO API
// =====================================================

app.get("/api/clients", async (req, res) => {

  let session;
  let queryOperation;

  try {

    console.log("Opening Databricks session...");

    session = await databricksClient.openSession();

    console.log("Running client portfolio query...");

    queryOperation = await session.executeStatement(`
      SELECT
        client_id,
        client_name,
        total_units,
        total_portfolio_value,
        snapshot_count
      FROM workspace.default.client_portfolio_mart
      ORDER BY client_id
    `);

    const result = await queryOperation.fetchAll();

    console.log(`Fetched ${result.length} clients`);

    res.json({
      success: true,
      count: result.length,
      data: result
    });

  } catch (error) {

    console.error("=================================");
    console.error("CLIENT API ERROR");
    console.error("=================================");
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch clients",
      error: error.message
    });

  } finally {

    if (queryOperation) {
      try {
        await queryOperation.close();
      } catch (error) {
        console.error("Query close error:", error);
      }
    }

    if (session) {
      try {
        await session.close();
      } catch (error) {
        console.error("Session close error:", error);
      }
    }

  }

});
// =====================================================
// SINGLE CLIENT API
// =====================================================

app.get("/api/clients/:id", async (req, res) => {

  let session;
  let queryOperation;

  try {

    const clientId = Number(req.params.id);

    // Validate client ID
    if (Number.isNaN(clientId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid client ID"
      });
    }

    console.log(`Fetching client ${clientId}...`);

    // Open Databricks session
    session = await databricksClient.openSession();

    // Query specific client
    queryOperation = await session.executeStatement(`
      SELECT
        client_id,
        client_name,
        total_units,
        total_portfolio_value,
        snapshot_count
      FROM workspace.default.client_portfolio_mart
      WHERE client_id = ${clientId}
    `);

    const result = await queryOperation.fetchAll();

    // Client not found
    if (result.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Client not found"
      });
    }

    // Return client
    res.json({
      success: true,
      data: result[0]
    });

  } catch (error) {

    console.error("=================================");
    console.error("SINGLE CLIENT API ERROR");
    console.error("=================================");
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch client",
      error: error.message
    });

  } finally {

    if (queryOperation) {
      try {
        await queryOperation.close();
      } catch (error) {
        console.error("Query close error:", error);
      }
    }

    if (session) {
      try {
        await session.close();
      } catch (error) {
        console.error("Session close error:", error);
      }
    }

  }

});
// =====================================================
// PORTFOLIO AUM API
// =====================================================

app.get("/api/portfolio", async (req, res) => {

  let session;
  let queryOperation;

  try {

    console.log("Fetching portfolio data...");

    session = await databricksClient.openSession();

    queryOperation = await session.executeStatement(`
      SELECT
        a.snapshot_id,
        a.client_key,
        c.client_name,
        a.scheme_key,
        s.scheme_name,
        a.units,
        a.market_value
      FROM workspace.default.fact_portfolio_aum a

      LEFT JOIN workspace.default.dim_client c
        ON a.client_key = c.client_key

      LEFT JOIN workspace.default.dim_scheme s
        ON a.scheme_key = s.scheme_key

      ORDER BY a.snapshot_id
    `);

    const result = await queryOperation.fetchAll();

    console.log(`Fetched ${result.length} portfolio records`);

    res.json({
      success: true,
      count: result.length,
      data: result
    });

  } catch (error) {

    console.error("=================================");
    console.error("PORTFOLIO API ERROR");
    console.error("=================================");
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch portfolio data",
      error: error.message
    });

  } finally {

    if (queryOperation) {
      try {
        await queryOperation.close();
      } catch (error) {
        console.error("Query close error:", error);
      }
    }

    if (session) {
      try {
        await session.close();
      } catch (error) {
        console.error("Session close error:", error);
      }
    }

  }

});
// =====================================================
// SIP ANALYTICS API
// =====================================================

app.get("/api/sip", async (req, res) => {

  let session;
  let queryOperation;

  try {

    console.log("Fetching SIP analytics...");

    session = await databricksClient.openSession();

    queryOperation = await session.executeStatement(`
      SELECT
        client_id,
        client_name,
        scheme_name,
        installment_count,
        total_sip_amount,
        latest_sip_amount,
        units,
        current_value,
        latest_nav
      FROM workspace.default.sip_portfolio_analytics_mart
      ORDER BY client_id
    `);

    const result = await queryOperation.fetchAll();

    console.log(`Fetched ${result.length} SIP records`);

    res.json({
      success: true,
      count: result.length,
      data: result
    });

  } catch (error) {

    console.error("=================================");
    console.error("SIP API ERROR");
    console.error("=================================");
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch SIP data",
      error: error.message
    });

  } finally {

    if (queryOperation) {
      try {
        await queryOperation.close();
      } catch (error) {
        console.error("Query close error:", error);
      }
    }

    if (session) {
      try {
        await session.close();
      } catch (error) {
        console.error("Session close error:", error);
      }
    }

  }

});
// =====================================================
// REDEMPTION ANALYTICS API
// =====================================================

app.get("/api/redemptions", async (req, res) => {

  let session;
  let queryOperation;

  try {

    console.log("Fetching redemption analytics...");

    session = await databricksClient.openSession();

    queryOperation = await session.executeStatement(`
      SELECT
        redemption_id,
        folio_id,
        client_id,
        client_name,
        scheme_id,
        scheme_name,
        date_key,
        amount,
        units
      FROM workspace.default.redemption_analytics_mart
      ORDER BY redemption_id
    `);

    const result = await queryOperation.fetchAll();

    console.log(`Fetched ${result.length} redemption records`);

    res.json({
      success: true,
      count: result.length,
      data: result
    });

  } catch (error) {

    console.error("=================================");
    console.error("REDEMPTION API ERROR");
    console.error("=================================");
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch redemption data",
      error: error.message
    });

  } finally {

    if (queryOperation) {
      try {
        await queryOperation.close();
      } catch (error) {
        console.error("Query close error:", error);
      }
    }

    if (session) {
      try {
        await session.close();
      } catch (error) {
        console.error("Session close error:", error);
      }
    }

  }

});
// =====================================================
// DASHBOARD SUMMARY API
// =====================================================

app.get("/api/dashboard", async (req, res) => {

  let session;

  try {

    console.log("Fetching dashboard summary...");

    session = await databricksClient.openSession();

    // ---------------------------------------------
    // Total clients
    // ---------------------------------------------

    const clientsQuery = await session.executeStatement(`
      SELECT COUNT(*) AS total_clients
      FROM workspace.default.client_portfolio_mart
    `);

    const clientsResult = await clientsQuery.fetchAll();
    await clientsQuery.close();


    // ---------------------------------------------
    // Portfolio summary
    // ---------------------------------------------

    const portfolioQuery = await session.executeStatement(`
      SELECT
        SUM(units) AS total_units,
        SUM(market_value) AS total_portfolio_value
      FROM workspace.default.fact_portfolio_aum
    `);

    const portfolioResult = await portfolioQuery.fetchAll();
    await portfolioQuery.close();


    // ---------------------------------------------
    // SIP summary
    // ---------------------------------------------

    const sipQuery = await session.executeStatement(`
      SELECT
        SUM(total_sip_amount) AS total_sip_amount
      FROM workspace.default.sip_portfolio_analytics_mart
    `);

    const sipResult = await sipQuery.fetchAll();
    await sipQuery.close();


    // ---------------------------------------------
    // Redemption summary
    // ---------------------------------------------

    const redemptionQuery = await session.executeStatement(`
      SELECT
        SUM(amount) AS total_redemption_amount
      FROM workspace.default.redemption_analytics_mart
    `);

    const redemptionResult = await redemptionQuery.fetchAll();
    await redemptionQuery.close();


    // ---------------------------------------------
    // Prepare response
    // ---------------------------------------------

    res.json({
      success: true,

      data: {
        total_clients: clientsResult[0].total_clients,

        total_units: portfolioResult[0].total_units,

        total_portfolio_value:
          portfolioResult[0].total_portfolio_value,

        total_sip_amount:
          sipResult[0].total_sip_amount,

        total_redemption_amount:
          redemptionResult[0].total_redemption_amount
      }
    });


  } catch (error) {

    console.error("=================================");
    console.error("DASHBOARD API ERROR");
    console.error("=================================");
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch dashboard data",
      error: error.message
    });

  } finally {

    if (session) {
      try {
        await session.close();
      } catch (error) {
        console.error("Session close error:", error);
      }
    }

  }

});
// =====================================================
// AI / RAG API
// =====================================================

app.post("/api/ai/ask", async (req, res) => {

  try {

    const { question } = req.body;

    // Validate question
    if (!question || !question.trim()) {

      return res.status(400).json({
        success: false,
        message: "Question is required"
      });

    }

    console.log("---------------------------------");
    console.log("AI QUESTION:");
    console.log(question);
    console.log("---------------------------------");

    // Send question to Python RAG server
    const ragResponse = await fetch(
      "http://127.0.0.1:8001/ask",
      {
        method: "POST",

        headers: {
          "Content-Type": "application/json"
        },

        body: JSON.stringify({
          question: question.trim()
        })
      }
    );

    // Read RAG response
    const ragData = await ragResponse.json();

    console.log("RAG RESPONSE:");
    console.log(ragData);

    // If RAG server failed
    if (!ragResponse.ok) {

      return res.status(500).json({
        success: false,
        message: "RAG server failed",
        error: ragData.error || ragData.message
      });

    }

    // Return answer to React
    res.json({
      success: true,
      question: question.trim(),
      answer: ragData.answer
    });

  } catch (error) {

    console.error("=================================");
    console.error("AI / RAG API ERROR");
    console.error("=================================");
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Failed to process AI question",
      error: error.message
    });

  }

});
// =====================================================
// START SERVER
// =====================================================

const PORT = 5001;

app.listen(PORT, async () => {

  console.log("---------------------------------");
  console.log(`Server running on http://localhost:${PORT}`);
  console.log("---------------------------------");

  await connectToDatabricks();

});
