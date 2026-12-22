import { askDenyse } from '../lib/denyse/assistant';
import { analyzeSummary } from '../lib/denyse/summary';
import { analyzeSales, type DenyseSale, type DenysePayment } from '../lib/denyse/sales';
import { useEffect, useState } from 'react';
import { analyzeCRM, type DenyseLead } from '../lib/denyse/crm';
import { loadDenyseCRM } from '../lib/denyse/crmData';
import { analyzeStock, type DenyseVehicle } from '../lib/denyse/stock';
import { getStockRecommendations } from '../lib/denyse/recommendations';
import {
  Users, Clock, CarFront, TrendingUp,
  Target, ClipboardList, MessageCircle
} from 'lucide-react';

const modules = [
  {
    title: 'Nuevos clientes',
    description: 'Oportunidades comerciales recibidas',
    icon: Users,
    color: '#0055FF'
  },
  {
    title: 'Seguimientos pendientes',
    description: 'Clientes que requieren atención',
    icon: Clock,
    color: '#FF6500'
  },
  {
    title: 'Alertas de stock',
    description: 'Vehículos que requieren revisión comercial',
    icon: CarFront,
    color: '#D6AD54'
  },
  {
    title: 'Ventas del mes',
    description: 'Rendimiento comercial de CARWIN',
    icon: TrendingUp,
    color: '#00C853'
  },
  {
    title: 'Oportunidades',
    description: 'Sugerencias y prioridades comerciales',
    icon: Target,
    color: '#FF008C'
  },
  {
    title: 'Resumen gerencial',
    description: 'Información estratégica del negocio',
    icon: ClipboardList,
    color: '#A855F7'
  }
];

type DenyseProps = {
  vehicles?: DenyseVehicle[];
  dailyStayCost?: number;
  sales?: DenyseSale[];
  payments?: DenysePayment[];
  onNavigate?: (view: 'crm' | 'inventory' | 'sales' | 'dashboard') => void;
};
  
export default function Denyse({
  vehicles,
  dailyStayCost,
  sales,
  payments,
  onNavigate
}: DenyseProps) {
    const [leads, setLeads] = useState<DenyseLead[]>([]);
  const [crmLoading, setCrmLoading] = useState(true);
  const [crmError, setCrmError] = useState('');
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');


  useEffect(() => {
    let active = true;

    loadDenyseCRM()
      .then(data => {
        if (active) setLeads(data);
      })
      .catch(() => {
        if (active) {
          setCrmError('No fue posible cargar el CRM.');
        }
      })
      .finally(() => {
        if (active) setCrmLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const crm = !crmLoading && !crmError
    ? analyzeCRM(leads)
    : null;
    const salesAnalysis =
    sales !== undefined && payments !== undefined
      ? analyzeSales(sales, payments)
      : null;
  const stock = vehicles !== undefined &&
    dailyStayCost !== undefined
    ? analyzeStock(vehicles, dailyStayCost)
    : null;
    const recommendations = stock
    ? getStockRecommendations(stock)
    : [];
    const summary = analyzeSummary(
    stock,
    crm,
    salesAnalysis
  );
  return (
    <section style={{
      background: '#080E19',
      borderRadius: 18,
      padding: 20,
      color: '#FFFFFF'
    }}>


      <div style={{
        background: 'linear-gradient(120deg, #141E2E, #26142D, #080E19)',
        border: '1px solid #FF008C',
        borderRadius: 22,
        padding: 24,
        marginBottom: 24,
        display: 'flex',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 28
      }}>
        <img src="/denyse-premium.webp" alt="Denyse"
          style={{ width: 220, maxWidth: '100%', borderRadius: 18, border: '2px solid #FF008C' }}
        />
        <div style={{ flex: '1 1 280px' }}>
          <h1 style={{ color: '#FF008C', fontSize: 36, fontWeight: 800, margin: 0 }}>
            DENYSE
          </h1>
          <p style={{ color: '#D6AD54', fontSize: 12, letterSpacing: 2 }}>
            INTELIGENCIA COMERCIAL CARWIN
          </p>
          <h2 style={{ fontSize: 24, fontWeight: 700, marginTop: 18 }}>
            ¡Hola, equipo CARWIN!
          </h2>
          <p style={{ color: '#DDE3ED', fontSize: 16, lineHeight: 1.6 }}>
            Estas son nuestras prioridades comerciales. Revisemos las oportunidades y hagamos que cada día cuente.
          </p>
        </div>
        <div style={{ flex: '1 1 220px', background: '#080E19', borderRadius: 16, padding: 20 }}>
          <h3 style={{ color: '#D6AD54', fontWeight: 700, marginBottom: 14 }}>
            PRIORIDADES COMERCIALES
          </h3>
          <p style={{ color: '#FF5268', marginBottom: 10 }}>
            Stock crítico: {stock ? stock.over90 : 'Sin datos'}
          </p>
          <p style={{ color: '#FF9500', marginBottom: 10 }}>
            Seguimientos vencidos: {crm ? crm.overdue.length : 'Sin datos'}
          </p>
          <p style={{ color: '#FFFFFF' }}>
            Oportunidades de stock: {stock ? recommendations.length : 'Sin datos'}
          </p>
        </div>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns:
          'repeat(auto-fit, minmax(min(100%, max(300px, 30%)), 1fr))',
        gap: 16
      }}>
        {modules.map(({ title, description, icon: Icon, color }) => (
          <div
            key={title}
            style={{
              background: '#141E2E',
              border: `1px solid ${color}`,
              borderRadius: 16,
              padding: 16,
              minHeight: 0,
                  display: 'flex',
                  flexDirection: 'column'
            }}
          >
            <Icon size={30} color={color} />

            <h3 style={{
              fontSize: 19,
              fontWeight: 700,
              marginTop: 12,
              marginBottom: 8
            }}>
              {title}
            </h3>

            <p style={{
              fontSize: 14,
              color: '#B4BCC8',
              lineHeight: 1.5
            }}>
              {description}
            </p>

           <div style={{
  fontSize: 14,
  color,
  marginTop: 14
}}>
              {title === 'Alertas de stock' && stock ? (
  <>
    <strong style={{ fontSize: 24 }}>
      {stock.total} vehículos activos
    </strong>

    <div style={{ marginTop: 12, lineHeight: 2 }}>
      <div>Físicos: {stock.physical}</div>
      <div>Virtuales: {stock.virtual}</div>

      <div style={{ color: '#438DFF' }}>
        Más de 30 días: {stock.over30}
      </div>

      <div style={{ color: '#FF9500' }}>
        Más de 60 días: {stock.over60}
      </div>

      <div style={{ color: '#FF4455' }}>
        Más de 90 días: {stock.over90}
      </div>

      <div style={{ color: '#D6AD54' }}>
        Estadía estimada: {
          stock.totalStayCost.toLocaleString(
            'es-CL',
            { style: 'currency', currency: 'CLP' }
          )
        }
      </div>

      {stock.invalidDates > 0 && (
        <div>
          Fechas por revisar: {stock.invalidDates}
        </div>
      )}
    </div>
  </>
) : title === 'Oportunidades' && stock ? (
  <>
    <strong style={{ fontSize: 24 }}>
      {recommendations.length} por revisar
    </strong>

    <div style={{ marginTop: 12 }}>
      {recommendations.length === 0 ? (
        <div style={{ color: '#00C853' }}>
          No hay alertas comerciales de antigüedad.
        </div>
      ) : (
        recommendations.map(v => (
          <div
            key={v.id}
            style={{
              background: '#080E19',
              borderLeft: `4px solid ${v.color}`,
              borderRadius: 8,
              padding: 12,
              marginBottom: 10
            }}
          >
            <strong style={{
              color: '#FFFFFF',
              fontSize: 14
            }}>
              {v.model}
            </strong>

            <div style={{ color: '#B4BCC8' }}>
              Patente: {v.plate}
            </div>

            <div style={{
              color: v.color,
              fontWeight: 700,
              marginTop: 6
            }}>
              {v.priority} · {
                v.days === null
                  ? 'Revisar fecha'
                  : `${v.days} dias`
              }
            </div>

            <div style={{ color: '#D6AD54' }}>
              Estadia: {
                v.stayCost === null
                  ? 'Por revisar'
                  : v.stayCost.toLocaleString(
                      'es-CL',
                      {
                        style: 'currency',
                        currency: 'CLP'
                      }
                    )
              }
            </div>

            <div style={{
              color: '#B4BCC8',
              marginTop: 8,
              lineHeight: 1.6
            }}>
              {v.recommendation}
            </div>
          </div>
        ))
      )}
    </div>
  </>
) : title === 'Nuevos clientes' ||
    title === 'Seguimientos pendientes' ? (
  crmLoading ? (
    <div>Cargando CRM...</div>
  ) : crmError ? (
    <div style={{ color: '#FF4455' }}>
      {crmError}
    </div>
  ) : crm ? (
    title === 'Nuevos clientes' ? (
      <>
        <strong style={{ fontSize: 24 }}>
          {crm.newLeads.length} clientes nuevos
        </strong>

        <div style={{ marginTop: 12, lineHeight: 2 }}>
          <div>Oportunidades activas: {crm.active}</div>
          <div>Total clientes: {crm.total}</div>

          <div style={{ color: '#FF4455' }}>
            Prioridad alta: {crm.highPriority.length}
          </div>

          <div style={{ color: '#00C853' }}>
            Ganados: {crm.won}
          </div>
        </div>
      </>
    ) : (
      <>
        <strong style={{
          fontSize: 24,
          color: '#FF9500'
        }}>
          {crm.dueToday.length} para hoy
        </strong>

        <div style={{ marginTop: 12, lineHeight: 2 }}>
          <div style={{ color: '#FF4455' }}>
            Vencidos: {crm.overdue.length}
          </div>

          <div style={{ color: '#D6AD54' }}>
            Sin seguimiento: {crm.withoutFollowUp.length}
          </div>

          <div style={{ color: '#FF008C' }}>
            Prioridad alta: {crm.highPriority.length}
          </div>
        </div>
      </>
    )
  ) : null
) : title === 'Ventas del mes' && salesAnalysis ? (
  <>
    <strong style={{ fontSize: 26, color: '#00C853' }}>
      {salesAnalysis.count} vendidos
    </strong>

    <div style={{ marginTop: 12, lineHeight: 2 }}>
      <div>
        Ventas: ${salesAnalysis.totalSales.toLocaleString('es-CL')}
      </div>

      <div>
        Precio promedio: ${salesAnalysis.averagePrice.toLocaleString('es-CL')}
      </div>

      <div style={{ color: '#00C853' }}>
        Pagos verificados: ${salesAnalysis.verifiedPayments.toLocaleString('es-CL')}
      </div>

      <div style={{ color: '#D6AD54' }}>
        Saldo pendiente: ${salesAnalysis.pendingPayments.toLocaleString('es-CL')}
      </div>

      <div>
        Operaciones por cobrar: {salesAnalysis.pendingOperations}
      </div>

      <div>
        Mes anterior: {salesAnalysis.previousCount} vendidos
      </div>

      <div style={{ color: '#FF008C' }}>
        Variación mensual: {
          salesAnalysis.salesVariation === null
            ? 'Sin base comparativa'
            : `${salesAnalysis.salesVariation.toFixed(1)}%`
        }
      </div>
    </div>
  </>
) : title === 'Resumen gerencial' ? (
  <>
    <strong style={{
      fontSize: 22,
      color: summary.statusColor
    }}>
      {summary.status}
    </strong>

    {!summary.complete && (
      <div style={{
        marginTop: 8,
        color: '#B4BCC8'
      }}>
        Información parcial: faltan datos por cargar.
      </div>
    )}

    <div style={{ marginTop: 12, lineHeight: 2 }}>
      <div>
        Stock activo: {summary.totalStock ?? 'No disponible'}
      </div>

      <div>
        Clientes activos: {summary.activeClients ?? 'No disponible'}
      </div>

      <div>
        Ventas del mes: {summary.monthlySales ?? 'No disponible'}
      </div>

      <div style={{ color: '#FF4455' }}>
        Alertas críticas: {summary.critical}
      </div>

      <div style={{ color: '#D6AD54' }}>
        Alertas importantes: {summary.high}
      </div>
    </div>

    <div style={{ marginTop: 16 }}>
      {summary.alerts.map(alert => (
        <div
          key={alert.title}
          style={{
            background: '#080E19',
            borderLeft: `4px solid ${alert.color}`,
            borderRadius: 8,
            padding: 12,
            marginBottom: 10
          }}
        >
          <strong style={{ color: alert.color }}>
            {alert.title}
          </strong>

          <div style={{
            marginTop: 6,
            fontSize: 14,
            color: '#B4BCC8'
          }}>
            {alert.detail}
          </div>
        </div>
      ))}

      {summary.complete && summary.alerts.length === 0 && (
        <div style={{ color: '#00C853' }}>
          Sin alertas comerciales detectadas.
        </div>
      )}
    </div>
  </>
) : 'PENDIENTE DE CONEXIÓN'}
</div>

          <div style={{ flexGrow: 1 }} />
              {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate(
                title === 'Nuevos clientes' ||
                title === 'Seguimientos pendientes'
                  ? 'crm'
                  : title === 'Ventas del mes'
                  ? 'sales'
                  : title === 'Resumen gerencial'
                  ? 'dashboard'
                  : 'inventory'
              )}
              style={{
                width: '100%',
                marginTop: 18,
                padding: '12px 16px',
                border: `1px solid ${color}`,
                borderRadius: 10,
                background: 'transparent',
                color: color,
                fontSize: 14,
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              {title === 'Nuevos clientes' ? 'Ir al CRM'
                : title === 'Seguimientos pendientes' ? 'Gestionar seguimientos'
                : title === 'Alertas de stock' ? 'Revisar inventario'
                : title === 'Ventas del mes' ? 'Revisar ventas'
                : title === 'Oportunidades' ? 'Gestionar vehículos'
                : 'Ir al Dashboard'} →
            </button>
          )}
</div>
))}
</div>

      <div style={{
        marginTop: 24,
        padding: 22,
        background: '#141E2E',
        border: '1px solid #FF008C',
        borderRadius: 16
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12
        }}>
          <MessageCircle
            size={28}
            color="#FF008C"
          />

          <h3 style={{
            fontSize: 19,
            fontWeight: 700
          }}>
            Conversa con Denyse
          </h3>
        </div>

        <div style={{ marginTop: 16 }}>
  <p style={{ color: '#B4BCC8' }}>
    Hola, equipo. ¿Qué necesitan saber hoy?
  </p>

  <div style={{
    display: 'flex',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 16
  }}>
    {[
      '¿Qué debemos priorizar hoy?',
      '¿Cómo está nuestro stock?',
      '¿Cuántos clientes tenemos?',
      '¿Cómo van las ventas?',
      '¿Tenemos seguimientos vencidos?'
    ].map(q => (
      <button
        key={q}
        type="button"
        onClick={() => {
          setQuestion(q);
          setAnswer(askDenyse(q, {
            stock, crm, sales: salesAnalysis, summary
          }));
        }}
        style={{
          padding: '10px 14px',
          border: '1px solid #FF008C',
          borderRadius: 10,
          background: 'transparent',
          color: '#FF69B4',
          cursor: 'pointer'
        }}
      >
        {q}
      </button>
    ))}
  </div>

  <form
    onSubmit={e => {
      e.preventDefault();
      if (!question.trim()) return;
      setAnswer(askDenyse(question, {
        stock, crm, sales: salesAnalysis, summary
      }));
    }}
    style={{
      display: 'flex',
      flexWrap: 'wrap',
      gap: 12,
      marginTop: 20
    }}
  >
    <input
      aria-label="Consulta comercial"
      value={question}
      onChange={e => setQuestion(e.target.value)}
      placeholder="Escribe tu consulta comercial..."
      style={{
        flex: '1 1 220px',
        minWidth: 0,
        padding: 14,
        borderRadius: 10,
        border: '1px solid #475569',
        background: '#080E19',
        color: '#FFFFFF',
        fontSize: 15
      }}
    />

    <button
      type="submit"
      disabled={!question.trim()}
      style={{
        padding: '14px 22px',
        background: '#FF008C',
        color: '#FFFFFF',
        border: 0,
        borderRadius: 10,
        fontWeight: 700,
        cursor: 'pointer'
      }}
    >
      Preguntar a Denyse
    </button>
  </form>

  {answer && (
    <div role="status" style={{
      marginTop: 20,
      padding: 20,
      background: '#080E19',
      borderLeft: '4px solid #FF008C',
      borderRadius: 12
    }}>
      <strong style={{ color: '#FF69B4' }}>
        DENYSE
      </strong>
      <p style={{
        color: '#DDE3ED',
        whiteSpace: 'pre-wrap',
        lineHeight: 1.8,
        marginTop: 12
      }}>
        {answer}
      </p>
    </div>
  )}
</div>
      </div>

      <p style={{
        textAlign: 'center',
        color: '#64748B',
        fontSize: 11,
        marginTop: 24
      }}>
        DENYSE · VERSIÓN 1.0 · CARWIN CONTROL
      </p>

    </section>
  );
}