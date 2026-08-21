import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from "recharts";

import "./App.css";

function App() {
  // =====================================================
  // STATE
  // =====================================================

  const [dashboard, setDashboard] = useState(null);
  const [clients, setClients] = useState([]);
  const [sipData, setSipData] = useState([]);
  const [redemptions, setRedemptions] = useState([]);

  // AI STATE
  const [aiQuestion, setAiQuestion] = useState("");
  const [aiAnswer, setAiAnswer] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");

  // CLIENT STATE
  const [search, setSearch] = useState("");
  const [selectedClient, setSelectedClient] = useState(null);
  const [activeSection, setActiveSection] =
    useState("dashboard");
  const [clientLoading, setClientLoading] = useState(false);

  // GENERAL STATE
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");


  // =====================================================
  // OPEN CLIENT DETAILS
  // =====================================================

  const openClientDetails = async (clientId) => {
    try {
      setClientLoading(true);

      const response = await fetch(
        `http://localhost:5001/api/clients/${clientId}`
      );

      const result = await response.json();

      if (!result.success) {
        throw new Error(result.message);
      }

      setSelectedClient(result.data);

    } catch (error) {
      console.error(
        "Client details error:",
        error
      );

      alert(
        "Failed to load client details"
      );

    } finally {
      setClientLoading(false);
    }
  };


  // =====================================================
  // ASK AI
  // =====================================================

  const askAI = async () => {

    if (!aiQuestion.trim()) {
      return;
    }

    try {

      setAiLoading(true);
      setAiAnswer("");
      setAiError("");

      const response = await fetch(
        "http://localhost:5001/api/ai/ask",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json"
          },

          body: JSON.stringify({
            question: aiQuestion.trim()
          })
        }
      );

      const result = await response.json();

      if (!result.success) {

        throw new Error(
          result.message ||
          "AI request failed"
        );

      }

      setAiAnswer(
        result.answer
      );

    } catch (error) {

      console.error(
        "AI Assistant Error:",
        error
      );

      setAiError(
        error.message ||
        "Unable to get AI answer"
      );

    } finally {

      setAiLoading(false);

    }
  };


  // =====================================================
  // FORMAT CURRENCY
  // =====================================================

  const formatCurrency = (value) => {

    return new Intl.NumberFormat(
      "en-IN",
      {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0
      }
    ).format(value || 0);

  };


  // =====================================================
  // FORMAT DATE
  // =====================================================

  const formatDate = (dateKey) => {

    if (!dateKey) {
      return "-";
    }

    const dateString = String(
      dateKey
    );

    const year =
      dateString.substring(0, 4);

    const month =
      dateString.substring(4, 6);

    const day =
      dateString.substring(6, 8);

    const date = new Date(
      `${year}-${month}-${day}`
    );

    return date.toLocaleDateString(
      "en-IN",
      {
        day: "2-digit",
        month: "short",
        year: "numeric"
      }
    );

  };


  // =====================================================
  // FETCH DATA
  // =====================================================

  useEffect(() => {

    const fetchData = async () => {

      try {

        const [
          dashboardResponse,
          clientsResponse,
          sipResponse,
          redemptionResponse
        ] = await Promise.all([

          fetch(
            "http://localhost:5001/api/dashboard"
          ),

          fetch(
            "http://localhost:5001/api/clients"
          ),

          fetch(
            "http://localhost:5001/api/sip"
          ),

          fetch(
            "http://localhost:5001/api/redemptions"
          )

        ]);


        if (
          !dashboardResponse.ok ||
          !clientsResponse.ok ||
          !sipResponse.ok ||
          !redemptionResponse.ok
        ) {

          throw new Error(
            "Failed to fetch API data"
          );

        }


        const dashboardResult =
          await dashboardResponse.json();

        const clientsResult =
          await clientsResponse.json();

        const sipResult =
          await sipResponse.json();

        const redemptionResult =
          await redemptionResponse.json();


        if (
          !dashboardResult.success ||
          !clientsResult.success ||
          !sipResult.success ||
          !redemptionResult.success
        ) {

          throw new Error(
            "API returned an error"
          );

        }


        setDashboard(
          dashboardResult.data
        );

        setClients(
          clientsResult.data
        );

        setSipData(
          sipResult.data
        );

        setRedemptions(
          redemptionResult.data
        );

        setLoading(false);

      } catch (error) {

        console.error(error);

        setError(
          error.message
        );

        setLoading(false);

      }

    };


    fetchData();

  }, []);


  // =====================================================
  // SEARCH CLIENTS
  // =====================================================

  const filteredClients =
    clients.filter((client) => {

      const searchText =
        search.toLowerCase();

      return (

        client.client_name
          .toLowerCase()
          .includes(searchText)

        ||

        String(client.client_id)
          .includes(searchText)

      );

    });


  // =====================================================
  // CHART DATA
  // =====================================================

  const portfolioChartData =
    clients.map((client) => ({

      name:
        client.client_name
          .split(" ")[0],

      value:
        client.total_portfolio_value

    }));


  const sipChartData =
    sipData.map((sip) => ({

      name:
        sip.client_name
          .split(" ")[0],

      value:
        sip.total_sip_amount

    }));


  const redemptionChartData =
    redemptions.map(
      (redemption) => ({

        name:
          redemption.client_name
            .split(" ")[0],

        value:
          redemption.amount

      })
    );


  // =====================================================
  // LOADING
  // =====================================================

  if (loading) {

    return (

      <div className="loading">

        <h2>
          Loading Mutual Fund Dashboard...
        </h2>

      </div>

    );

  }


  // =====================================================
  // ERROR
  // =====================================================

  if (error) {

    return (

      <div className="error">

        <h2>
          Unable to load dashboard
        </h2>

        <p>
          {error}
        </p>

      </div>

    );

  }


  // =====================================================
  // MAIN DASHBOARD
  // =====================================================

  return (

    <div className="app-layout">


      {/* =================================================
          SIDEBAR
      ================================================= */}

      <aside className="sidebar">


        {/* LOGO */}

        <div className="sidebar-logo">

          <div className="logo-icon">
            MF
          </div>

          <div>

            <h2>
              Mutual Fund
            </h2>

            <span>
              Analytics
            </span>

          </div>

        </div>


        {/* NAVIGATION */}

        <nav className="sidebar-nav">


          {/* DASHBOARD */}

          <button
            className={
              activeSection === "dashboard"
                ? "nav-item active"
                : "nav-item"
            }

            onClick={() => {

              setActiveSection(
                "dashboard"
              );

              document
                .getElementById(
                  "dashboard"
                )
                ?.scrollIntoView({
                  behavior: "smooth"
                });

            }}
          >

            <span>
              ▣
            </span>

            Dashboard

          </button>


          {/* CLIENTS */}

          <button
            className={
              activeSection === "clients"
                ? "nav-item active"
                : "nav-item"
            }

            onClick={() => {

              setActiveSection(
                "clients"
              );

              document
                .getElementById(
                  "clients"
                )
                ?.scrollIntoView({
                  behavior: "smooth"
                });

            }}
          >

            <span>
              ◉
            </span>

            Clients

          </button>


          {/* PORTFOLIO */}

          <button
            className={
              activeSection === "portfolio"
                ? "nav-item active"
                : "nav-item"
            }

            onClick={() => {

              setActiveSection(
                "portfolio"
              );

              document
                .getElementById(
                  "portfolio"
                )
                ?.scrollIntoView({
                  behavior: "smooth"
                });

            }}
          >

            <span>
              ▤
            </span>

            Portfolio

          </button>


          {/* SIP */}

          <button
            className={
              activeSection === "sip"
                ? "nav-item active"
                : "nav-item"
            }

            onClick={() => {

              setActiveSection(
                "sip"
              );

              document
                .getElementById(
                  "sip"
                )
                ?.scrollIntoView({
                  behavior: "smooth"
                });

            }}
          >

            <span>
              ↗
            </span>

            SIP Analytics

          </button>


          {/* REDEMPTIONS */}

          <button
            className={
              activeSection === "redemptions"
                ? "nav-item active"
                : "nav-item"
            }

            onClick={() => {

              setActiveSection(
                "redemptions"
              );

              document
                .getElementById(
                  "redemptions"
                )
                ?.scrollIntoView({
                  behavior: "smooth"
                });

            }}
          >

            <span>
              ↘
            </span>

            Redemptions

          </button>


          {/* AI ASSISTANT */}

          <button
            className={
              activeSection === "ai-assistant"
                ? "nav-item active"
                : "nav-item"
            }

            onClick={() => {

              setActiveSection(
                "ai-assistant"
              );

              document
                .getElementById(
                  "ai-assistant"
                )
                ?.scrollIntoView({
                  behavior: "smooth"
                });

            }}
          >

            <span>
              ✦
            </span>

            AI Assistant

          </button>


        </nav>


        {/* SIDEBAR STATUS */}

        <div className="sidebar-bottom">

          <div className="api-indicator">

            <span></span>

            API Connected

          </div>

          <small>
            Databricks
          </small>

        </div>

      </aside>


      {/* =================================================
          MAIN APPLICATION
      ================================================= */}

      <div className="dashboard">


        {/* HEADER */}

        <header className="header">

          <div>

            <h1>
              MUTUAL FUND ANALYTICS
            </h1>

            <p>
              Portfolio Management Dashboard
            </p>

          </div>

        </header>


        <main>


          {/* =================================================
              SUMMARY CARDS
          ================================================= */}

          <section
            className="cards"
            id="dashboard"
          >


            <div className="card">

              <div className="card-title">
                Total Clients
              </div>

              <div className="card-value">

                {dashboard.total_clients}

              </div>

            </div>


            <div className="card">

              <div className="card-title">
                Portfolio Value
              </div>

              <div className="card-value">

                {formatCurrency(
                  dashboard.total_portfolio_value
                )}

              </div>

            </div>


            <div className="card">

              <div className="card-title">
                Total Units
              </div>

              <div className="card-value">

                {dashboard.total_units.toLocaleString(
                  "en-IN"
                )}

              </div>

            </div>


            <div className="card">

              <div className="card-title">
                SIP Amount
              </div>

              <div className="card-value">

                {formatCurrency(
                  dashboard.total_sip_amount
                )}

              </div>

            </div>


            <div className="card">

              <div className="card-title">
                Redemptions
              </div>

              <div className="card-value">

                {formatCurrency(
                  dashboard.total_redemption_amount
                )}

              </div>

            </div>


          </section>


          {/* =================================================
              CHARTS
          ================================================= */}

          <section
            className="charts-grid"
            id="portfolio"
          >


            {/* PORTFOLIO CHART */}

            <div className="chart-card">

              <h2>
                Portfolio Value by Client
              </h2>

              <ResponsiveContainer
                width="100%"
                height={350}
              >

                <BarChart
                  data={
                    portfolioChartData
                  }

                  margin={{
                    top: 20,
                    right: 20,
                    left: 10,
                    bottom: 70
                  }}
                >

                  <CartesianGrid
                    strokeDasharray="3 3"
                  />

                  <XAxis
                    dataKey="name"
                    angle={-35}
                    textAnchor="end"
                    interval={0}
                  />

                  <YAxis />

                  <Tooltip
                    formatter={(value) =>
                      formatCurrency(value)
                    }
                  />

                  <Bar
                    dataKey="value"
                    name="Portfolio Value"
                  />

                </BarChart>

              </ResponsiveContainer>

            </div>


            {/* SIP CHART */}

            <div className="chart-card">

              <h2>
                SIP Amount by Client
              </h2>

              <ResponsiveContainer
                width="100%"
                height={350}
              >

                <BarChart
                  data={
                    sipChartData
                  }

                  margin={{
                    top: 20,
                    right: 20,
                    left: 10,
                    bottom: 70
                  }}
                >

                  <CartesianGrid
                    strokeDasharray="3 3"
                  />

                  <XAxis
                    dataKey="name"
                    angle={-35}
                    textAnchor="end"
                    interval={0}
                  />

                  <YAxis />

                  <Tooltip
                    formatter={(value) =>
                      formatCurrency(value)
                    }
                  />

                  <Bar
                    dataKey="value"
                    name="SIP Amount"
                  />

                </BarChart>

              </ResponsiveContainer>

            </div>


            {/* REDEMPTION CHART */}

            <div className="chart-card">

              <h2>
                Redemption Amount by Client
              </h2>

              <ResponsiveContainer
                width="100%"
                height={350}
              >

                <BarChart
                  data={
                    redemptionChartData
                  }

                  margin={{
                    top: 20,
                    right: 20,
                    left: 10,
                    bottom: 70
                  }}
                >

                  <CartesianGrid
                    strokeDasharray="3 3"
                  />

                  <XAxis
                    dataKey="name"
                    angle={-35}
                    textAnchor="end"
                    interval={0}
                  />

                  <YAxis />

                  <Tooltip
                    formatter={(value) =>
                      formatCurrency(value)
                    }
                  />

                  <Bar
                    dataKey="value"
                    name="Redemption Amount"
                  />

                </BarChart>

              </ResponsiveContainer>

            </div>


          </section>


          {/* =================================================
              CLIENT PORTFOLIO
          ================================================= */}

          <section
            className="table-section"
            id="clients"
          >

            <div className="section-header">

              <div>

                <h2>
                  Client Portfolio
                </h2>

                <p>
                  {clients.length} clients loaded from Databricks
                </p>

              </div>


              <input
                type="text"
                placeholder="Search client..."
                value={search}

                onChange={(event) =>
                  setSearch(
                    event.target.value
                  )
                }

              />

            </div>


            <div className="table-container">

              <table>

                <thead>

                  <tr>

                    <th>
                      Client ID
                    </th>

                    <th>
                      Client Name
                    </th>

                    <th>
                      Total Units
                    </th>

                    <th>
                      Portfolio Value
                    </th>

                    <th>
                      Snapshots
                    </th>

                  </tr>

                </thead>


                <tbody>

                  {filteredClients.map(
                    (client) => (

                      <tr
                        key={
                          client.client_id
                        }
                      >

                        <td>
                          {client.client_id}
                        </td>

                        <td
                          className="client-name clickable"

                          onClick={() =>
                            openClientDetails(
                              client.client_id
                            )
                          }
                        >

                          {client.client_name}

                        </td>

                        <td>

                          {client.total_units.toLocaleString(
                            "en-IN"
                          )}

                        </td>

                        <td>

                          {formatCurrency(
                            client.total_portfolio_value
                          )}

                        </td>

                        <td>

                          {client.snapshot_count}

                        </td>

                      </tr>

                    )
                  )}

                </tbody>

              </table>

            </div>

          </section>


          {/* =================================================
              SIP ANALYTICS
          ================================================= */}

          <section
            className="table-section"
            id="sip"
          >

            <div className="section-header">

              <div>

                <h2>
                  SIP Analytics
                </h2>

                <p>
                  {sipData.length} SIP records
                </p>

              </div>

            </div>


            <div className="table-container">

              <table>

                <thead>

                  <tr>

                    <th>
                      Client
                    </th>

                    <th>
                      Scheme
                    </th>

                    <th>
                      Installments
                    </th>

                    <th>
                      Total SIP
                    </th>

                    <th>
                      Latest SIP
                    </th>

                    <th>
                      Units
                    </th>

                    <th>
                      Current Value
                    </th>

                    <th>
                      NAV
                    </th>

                  </tr>

                </thead>


                <tbody>

                  {sipData.map(
                    (sip) => (

                      <tr
                        key={
                          sip.client_id
                        }
                      >

                        <td className="client-name">

                          {sip.client_name}

                        </td>

                        <td>

                          {sip.scheme_name ||
                            "Unmatched"}

                        </td>

                        <td>

                          {sip.installment_count}

                        </td>

                        <td>

                          {formatCurrency(
                            sip.total_sip_amount
                          )}

                        </td>

                        <td>

                          {formatCurrency(
                            sip.latest_sip_amount
                          )}

                        </td>

                        <td>

                          {sip.units.toLocaleString(
                            "en-IN"
                          )}

                        </td>

                        <td>

                          {formatCurrency(
                            sip.current_value
                          )}

                        </td>

                        <td>

                          {sip.latest_nav}

                        </td>

                      </tr>

                    )
                  )}

                </tbody>

              </table>

            </div>

          </section>


          {/* =================================================
              REDEMPTION ANALYTICS
          ================================================= */}

          <section
            className="table-section"
            id="redemptions"
          >

            <div className="section-header">

              <div>

                <h2>
                  Redemption Analytics
                </h2>

                <p>
                  {redemptions.length} redemption records
                </p>

              </div>

            </div>


            <div className="table-container">

              <table>

                <thead>

                  <tr>

                    <th>
                      Redemption ID
                    </th>

                    <th>
                      Client
                    </th>

                    <th>
                      Scheme
                    </th>

                    <th>
                      Date
                    </th>

                    <th>
                      Amount
                    </th>

                    <th>
                      Units
                    </th>

                  </tr>

                </thead>


                <tbody>

                  {redemptions.map(
                    (redemption) => (

                      <tr
                        key={
                          redemption.redemption_id
                        }
                      >

                        <td>
                          {redemption.redemption_id}
                        </td>

                        <td className="client-name">

                          {redemption.client_name}

                        </td>

                        <td>

                          {redemption.scheme_name}

                        </td>

                        <td>

                          {formatDate(
                            redemption.date_key
                          )}

                        </td>

                        <td>

                          {formatCurrency(
                            redemption.amount
                          )}

                        </td>

                        <td>

                          {redemption.units}

                        </td>

                      </tr>

                    )
                  )}

                </tbody>

              </table>

            </div>

          </section>


          {/* =================================================
              CLIENT DETAILS MODAL
          ================================================= */}

          {selectedClient && (

            <div
              className="modal-overlay"

              onClick={() =>
                setSelectedClient(null)
              }
            >

              <div
                className="client-modal"

                onClick={(event) =>
                  event.stopPropagation()
                }
              >


                <div className="modal-header">

                  <div>

                    <h2>
                      Client Details
                    </h2>

                    <p>
                      Portfolio information
                    </p>

                  </div>


                  <button
                    className="close-button"

                    onClick={() =>
                      setSelectedClient(null)
                    }
                  >
                    ×
                  </button>

                </div>


                <div className="client-profile">

                  <div className="profile-avatar">

                    {selectedClient.client_name
                      .charAt(0)
                      .toUpperCase()}

                  </div>


                  <div>

                    <h3>

                      {selectedClient.client_name}

                    </h3>

                    <p>

                      Client ID:
                      {" "}
                      {selectedClient.client_id}

                    </p>

                  </div>

                </div>


                <div className="details-grid">


                  <div className="detail-card">

                    <span>
                      Total Units
                    </span>

                    <strong>

                      {selectedClient.total_units.toLocaleString(
                        "en-IN"
                      )}

                    </strong>

                  </div>


                  <div className="detail-card">

                    <span>
                      Portfolio Value
                    </span>

                    <strong>

                      {formatCurrency(
                        selectedClient.total_portfolio_value
                      )}

                    </strong>

                  </div>


                  <div className="detail-card">

                    <span>
                      Snapshots
                    </span>

                    <strong>

                      {selectedClient.snapshot_count}

                    </strong>

                  </div>


                </div>


                <div className="modal-footer">

                  <button
                    onClick={() =>
                      setSelectedClient(null)
                    }
                  >
                    Close
                  </button>

                </div>


              </div>

            </div>

          )}


          {/* =================================================
              AI ASSISTANT
          ================================================= */}

          <section
            className="ai-section"
            id="ai-assistant"
          >

            <div className="ai-header">

              <div>

                <h2>
                  AI Mutual Fund Assistant
                </h2>

                <p>
                  Ask questions about portfolios,
                  SIPs, redemptions, and clients.
                </p>

              </div>

            </div>


            <div className="ai-chat-box">


              <div className="ai-input-area">

                <input
                  type="text"

                  placeholder="Ask something like: Tell me about Piyush Vishwakarma's portfolio"

                  value={aiQuestion}

                  onChange={(event) =>
                    setAiQuestion(
                      event.target.value
                    )
                  }

                  onKeyDown={(event) => {

                    if (event.key === "Enter") {
                      askAI();
                    }

                  }}

                />


                <button
                  onClick={askAI}

                  disabled={
                    aiLoading ||
                    !aiQuestion.trim()
                  }
                >

                  {aiLoading
                    ? "Thinking..."
                    : "Ask AI"}

                </button>

              </div>


              {aiError && (

                <div className="ai-error">

                  {aiError}

                </div>

              )}


              {aiLoading && (

                <div className="ai-loading">

                  AI is analyzing your mutual fund data...

                </div>

              )}


              {aiAnswer &&
                !aiLoading && (

                  <div className="ai-answer">

                    <div className="ai-answer-title">

                      AI Answer

                    </div>

                    <p>

                      {aiAnswer}

                    </p>

                  </div>

                )}


            </div>

          </section>


          {/* =================================================
              STATUS
          ================================================= */}

          <section
            className="status-section"
          >

            <div className="connection-status">

              <span></span>

              API Connected

            </div>


            <p>

              Data is fetched from Databricks
              through the Node.js REST API.

            </p>

          </section>


        </main>

      </div>

    </div>

  );

}

export default App;
