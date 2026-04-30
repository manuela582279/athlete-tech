import { useState } from "react";
import { useNavigate } from "react-router-dom";

export default function Plans() {
  const navigate = useNavigate();
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [buyerName, setBuyerName] = useState("");
  const [buyerEmail, setBuyerEmail] = useState("");
  const [buyerCPF, setBuyerCPF] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [pixKey, setPixKey] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [cardName, setCardName] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const [processing, setProcessing] = useState(false);
  const [paid, setPaid] = useState(false);

  const plans = [
    {
      name: "Free",
      color: "var(--at-muted)",
      price: "Gratuito",
      description: "Para testar a plataforma e acompanhar performance básica.",
      features: [
        "Dashboard limitado",
        "Até 3 análises/mês",
        "Histórico de 30 dias",
        "Suporte básico",
      ],
    },
    {
      name: "Basic",
      color: "var(--at-primary)",
      price: "R$ 9,90/mês",
      description: "Ideal para começar o acompanhamento de performance.",
      features: [
        "Dashboard básico",
        "Até 20 sessões/mês",
        "Relatórios essenciais",
        "Histórico completo",
        "Suporte por email",
      ],
    },
    {
      name: "Pro / Elite",
      color: "var(--at-secondary)",
      price: "R$ 299,90/mês",
      description: "Plano unificado Pro e Elite com recursos avançados.",
      featured: true,
      features: [
        "Tudo do Basic",
        "Análises IA em tempo real",
        "Relatórios avançados",
        "Comparativo treino x jogo",
        "Sessões ilimitadas",
        "Insights preditivos",
        "Acompanhamento dedicado",
        "Suporte prioritário",
      ],
    },
  ];

  return (
    <div className="fade-in-up">
      <div className="page-heading">
        <h1>Planos</h1>
        <p>Compare os planos Free, Basic, Pro e Elite da plataforma.</p>
      </div>

      <div className="row g-3">
        {plans.map((plan) => (
          <div className="col-12 col-md-6 col-lg-3" key={plan.name}>
            <div
              className="at-card h-100"
              onClick={() => setSelectedPlan(plan)}
              style={{
                cursor: "pointer",
                borderColor: plan.featured
                  ? "var(--at-primary)"
                  : "var(--at-border)",
                boxShadow: plan.featured
                  ? "0 0 0 1px var(--at-primary-dim), var(--at-shadow-lg)"
                  : "none",
              }}
            >
              <div
                className="at-card-header"
                style={{
                  borderBottomColor: "var(--at-border)",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <h3 className="at-card-title" style={{ margin: 0 }}>
                  {plan.name}
                </h3>
                <span
                  className="at-badge"
                  style={{ color: "var(--at-black)", background: plan.color }}
                >
                  {plan.price}
                </span>
              </div>

              <div
                className="at-card-body"
                style={{ display: "grid", gap: "0.9rem" }}
              >
                <p
                  style={{
                    margin: 0,
                    color: "var(--at-muted)",
                    fontSize: "0.9rem",
                  }}
                >
                  {plan.description}
                </p>

                <div style={{ display: "grid", gap: "0.55rem" }}>
                  {plan.features.map((feature) => (
                    <div
                      key={feature}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "0.5rem",
                        fontSize: "0.88rem",
                        color: "var(--at-text)",
                      }}
                    >
                      <i
                        className="bi bi-check-circle-fill"
                        style={{ color: plan.color }}
                      />
                      <span>{feature}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {selectedPlan && (
        <div className="at-card mt-4">
          <div className="at-card-header">
            <h3 className="at-card-title">Cadastro / Pagamento</h3>
          </div>
          <div className="at-card-body" style={{ display: "grid", gap: "0.75rem" }}>
            <div>
              <strong>Plano:</strong> {selectedPlan.name} — {selectedPlan.price}
            </div>
            <div>
              <label style={{ fontSize: "0.75rem", color: "var(--at-muted)", fontWeight: 600 }}>Nome completo</label>
              <input className="at-input" value={buyerName} onChange={(e)=>setBuyerName(e.target.value)} />
            </div>
            <div>
              <label style={{ fontSize: "0.75rem", color: "var(--at-muted)", fontWeight: 600 }}>Email</label>
              <input className="at-input" value={buyerEmail} onChange={(e)=>setBuyerEmail(e.target.value)} />
            </div>
            <div>
              <label style={{ fontSize: "0.75rem", color: "var(--at-muted)", fontWeight: 600 }}>CPF</label>
              <input className="at-input" value={buyerCPF} onChange={(e)=>setBuyerCPF(e.target.value)} placeholder="000.000.000-00" />
            </div>

            <div>
              <label style={{ fontSize: "0.75rem", color: "var(--at-muted)", fontWeight: 600 }}>Forma de pagamento</label>
              <div style={{ display: "flex", gap: "0.5rem", marginTop: "0.5rem" }}>
                {[
                  { key: "pix", icon: "bi-qr-code", label: "PIX" },
                  { key: "credit", icon: "bi-credit-card-2-front-fill", label: "Cartão de Crédito" },
                  { key: "debit", icon: "bi-bank", label: "Débito" },
                ].map((p) => (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => setPaymentMethod(p.key)}
                    className="btn-at-outline"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.5rem",
                      padding: "0.5rem 0.75rem",
                      background: paymentMethod === p.key ? "var(--at-primary-dim)" : "var(--at-dark)",
                      border: paymentMethod === p.key ? "2px solid var(--at-primary)" : undefined,
                      color: "var(--at-text)",
                      cursor: "pointer",
                    }}
                    aria-pressed={paymentMethod === p.key}
                  >
                    <i className={`bi ${p.icon}`} style={{ fontSize: "1.05rem", color: paymentMethod === p.key ? "var(--at-primary)" : "var(--at-muted)" }} />
                    <span style={{ fontSize: "0.9rem" }}>{p.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {paymentMethod === 'pix' && (
              <div>
                <label style={{ fontSize: "0.75rem", color: "var(--at-muted)", fontWeight: 600 }}>Chave PIX</label>
                <input className="at-input" value={pixKey} onChange={(e)=>setPixKey(e.target.value)} placeholder="CPF, email ou chave" />
              </div>
            )}

            {(paymentMethod === 'credit' || paymentMethod === 'debit') && (
              <>
                <div>
                  <label style={{ fontSize: "0.75rem", color: "var(--at-muted)", fontWeight: 600 }}>Número do cartão</label>
                  <input className="at-input" value={cardNumber} onChange={(e)=>setCardNumber(e.target.value)} placeholder="0000 0000 0000 0000" />
                </div>
                <div>
                  <label style={{ fontSize: "0.75rem", color: "var(--at-muted)", fontWeight: 600 }}>Nome no cartão</label>
                  <input className="at-input" value={cardName} onChange={(e)=>setCardName(e.target.value)} />
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <div style={{ flex: 1 }}>
                    <label style={{ fontSize: "0.75rem", color: "var(--at-muted)", fontWeight: 600 }}>Validade</label>
                    <input className="at-input" value={cardExpiry} onChange={(e)=>setCardExpiry(e.target.value)} placeholder="MM/AA" />
                  </div>
                  <div style={{ width: 120 }}>
                    <label style={{ fontSize: "0.75rem", color: "var(--at-muted)", fontWeight: 600 }}>CVV</label>
                    <input className="at-input" value={cardCvv} onChange={(e)=>setCardCvv(e.target.value)} placeholder="123" />
                  </div>
                </div>
              </>
            )}
            <div style={{ color: "var(--at-muted)", fontSize: "0.9rem" }}>
              Pagamento simulado — nenhum dado real é enviado.
            </div>

            <div style={{ display: "flex", gap: "0.5rem" }}>
              <button
                className="btn-at-primary"
                disabled={processing || paid || !buyerName || !buyerEmail || !buyerCPF || !paymentMethod || (paymentMethod==='pix' && !pixKey) || ((paymentMethod==='credit' || paymentMethod==='debit') && (!cardNumber || !cardName || !cardExpiry || !cardCvv))}
                onClick={async ()=>{
                  setProcessing(true);
                  await new Promise(r=>setTimeout(r,1200));
                  setProcessing(false);
                  setPaid(true);
                }}
              >
                {processing ? "Processando..." : paid ? "Pago" : `Confirmar pagamento — ${selectedPlan.price}`}
              </button>
              <button
                className="btn-at-outline"
                onClick={()=>{
                  if(paid){
                    navigate('/dashboard');
                    return;
                  }
                  setSelectedPlan(null);
                  setBuyerName("");
                  setBuyerEmail("");
                  setBuyerCPF("");
                  setPaymentMethod("");
                  setPixKey("");
                  setCardNumber("");
                  setCardName("");
                  setCardExpiry("");
                  setCardCvv("");
                }}
              >
                {paid ? "Ir para dashboard" : "Cancelar"}
              </button>
            </div>

            {paid && (
              <div className="at-alert success">
                <i className="bi bi-check-circle-fill" /> Pagamento concluído com sucesso! Assinatura ativa.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
