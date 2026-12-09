import { useState } from 'react';
import jsPDF from 'jspdf';

type Vehicle = {
  id: string;
  model: string;
  plate: string;
  kilometers: number;
  color: string;
};

type Sale = {
  id: string;
  vehicle_id: string;
  folio: string;
  buyer_name: string;
  buyer_rut: string;
  buyer_address: string;
  buyer_phone: string;
  sold_at: string;
  real_sale_price: number;
  transfer_mode?: string | null;
  transfer_cost?: number | null;
  status: string;
  terms: string;
};

type Payment = {
  sale_id: string;
  amount: number;
  verified: boolean;
  method: string;
  id?: string;
};

type Props = {
  vehicles: Vehicle[];
  sales: Sale[];
  salePayments: Payment[];
};

// Borradores en memoria: separados por venta, sin escribir en Supabase.
const drafts = new Map<string, Record<string,string>>();
const rutFormat = (value: string) => {
  const clean = (value || '').toUpperCase().replace(/[^0-9K]/g, '');
  if (!/^\d{1,8}[0-9K]$/.test(clean)) return value || '';
  return clean.slice(0,-1).replace(/\B(?=(\d{3})+(?!\d))/g,'.') + '-' + clean.slice(-1);
};
const paymentLabel = (method: string) => ({cash:'Efectivo',bank_draft:'Vale vista',bank_transfer:'Transferencia bancaria',card:'Tarjeta',trade_in:'Vehículo en parte de pago'} as Record<string,string>)[method] || method;
const titles = [
  'Nota de venta',
  'Declaración PEP',
  'Declaración de origen de fondos',
  'Declaración de no contratación de seguro',
  'Acta de entrega y recepción'
];

const money = (n: number) =>
  new Intl.NumberFormat('es-CL', {
    style: 'currency',
    currency: 'CLP'
  }).format(n);

const normalize = (s: string) =>
  (s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

export default function DocumentosPro({
  vehicles,
  sales,
  salePayments
}: Props) {
  const [query, setQuery] = useState('');
  const [saleId, setSaleId] = useState('');
  const [selected, setSelected] = useState<number[]>([0,1,2,3,4]);
  const [extra, setExtra] = useState<Record<string,string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const results = sales.filter(s => {
    const v = vehicles.find(v => v.id === s.vehicle_id);
    return s.status === 'completed' &&
      (!query || [s.folio, s.buyer_rut, s.buyer_name, v?.plate || '']
        .some(x => normalize(x).includes(normalize(query))));
  });

  const sale = sales.find(s => s.id === saleId && s.status === 'completed');
  const vehicle = vehicles.find(v => v.id === sale?.vehicle_id);
  const payments = salePayments.filter(p => p.sale_id === sale?.id);
  const received = payments.filter(p => p.verified)
    .reduce((a,p) => a + Number(p.amount), 0);
  const total = Number(sale?.real_sale_price || 0) +
    (sale?.transfer_mode === 'separate' ? Number(sale.transfer_cost || 0) : 0);
  const registered = payments.reduce((a,p) => a + Number(p.amount), 0);
  const unverified = payments.filter(p => !p.verified).reduce((a,p) => a + Number(p.amount), 0);
  const balance = Math.max(0, total - registered);
  const transfer = sale?.transfer_mode === 'separate' ? Number(sale.transfer_cost || 0) : 0;
  const updateExtra = (key: string, value: string) => setExtra(old => {
    const next = {...old, [key]:value};
    if(saleId) drafts.set(saleId,next);
    return next;
  });

  const field = (key: string, label: string) => (
    <label key={key}>
      {label}
      <input value={extra[key] || ''}
        onChange={e => updateExtra(key,e.target.value)}/>
    </label>
  );

  const choice = (key: string, label: string, options: string[]) => (
    <label>
      {label}
      <select value={extra[key] || ''}
        onChange={e => updateExtra(key,e.target.value)}>
        <option value="">Por confirmar</option>
        {options.map(o => <option key={o}>{o}</option>)}
      </select>
    </label>
  );

  async function generate(preview: boolean) {
    if (!sale || !vehicle || !selected.length || busy) return;
    setBusy(true);
    setError('');

    try {
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'letter'
      });

      const logo = new Image();
      logo.src = '/assets/images/Logo_Documentos.webp';
      try { await logo.decode(); } catch { logo.src = '/assets/images/Logo_Oficial.jpeg'; await logo.decode(); }
const canvas = document.createElement('canvas');
canvas.width = logo.naturalWidth;
canvas.height = logo.naturalHeight;
const ctx = canvas.getContext('2d');
if (!ctx) throw new Error('No se pudo procesar el logo');
ctx.drawImage(logo, 0, 0);
const logoData = canvas.toDataURL('image/jpeg', 0.95);
      const date = new Date().toLocaleDateString('es-CL',{
        timeZone:'America/Santiago'
      });

      selected.forEach((doc,index) => {
        if(index) pdf.addPage();

        pdf.setFillColor(255,255,255);
        pdf.rect(0,0,216,279,'F');
       pdf.addImage(logoData, 'JPEG', 14, 10, 76, 76 * logo.naturalHeight / logo.naturalWidth);

        pdf.setTextColor(12,34,65);
        pdf.setFont('helvetica','bold');
        pdf.setFontSize(12);
        pdf.setFontSize(8);

        pdf.setDrawColor(190,145,50);
        pdf.setLineWidth(1.3);
        pdf.line(14,46,202,46);

        let y = 52;
        const footer = () => {
          pdf.setDrawColor(190,145,50); pdf.setLineWidth(.3); pdf.line(14,260,202,260);
          pdf.setFont('helvetica','normal'); pdf.setFontSize(8); pdf.setTextColor(12,34,65);
          pdf.text('CARWIN AUTOMOTORA | Av. Vitacura 4607 · Nivel -3 · Oficina N°22',14,265);
          pdf.text('Paseo el Tamarugo · Vitacura, Santiago · www.carwin.cl',14,270);
        };
        const ensure = (height:number) => {
          if(y + height <= 230) return;
          footer(); pdf.addPage();
          pdf.addImage(logoData,'JPEG',14,10,60,60*logo.naturalHeight/logo.naturalWidth);
          pdf.setFont('helvetica','bold'); pdf.setFontSize(11); pdf.setTextColor(12,34,65);
          pdf.text(titles[doc] + ' · Continuación',14,43);
          y = 54;
        };

        const paragraph = (value:string) => {
          pdf.setFont('helvetica','normal');
          pdf.setFontSize(10);
          pdf.setTextColor(35,45,60);
          const lines = pdf.splitTextToSize(value,188);
          for(const line of lines) { ensure(6); pdf.setFont('helvetica','normal'); pdf.setFontSize(10); pdf.setTextColor(35,45,60); pdf.text(line,14,y); y += 4.5; }
          y += 3;
        };

        const section = (value:string) => {
          ensure(25);
          pdf.setFillColor(12,34,65);
          pdf.rect(14,y,188,8,'F');
          pdf.setTextColor(255,255,255);
          pdf.setFont('helvetica','bold');
          pdf.setFontSize(9);
          pdf.text(value,18,y+5.5);
          y += 11;
        };

        const pair = (a:string,b:string,c:string,d:string) => {
          pdf.setFont('helvetica','bold'); pdf.setFontSize(10);
          const left = pdf.splitTextToSize(b || 'Por completar',88);
          const right = pdf.splitTextToSize(d || 'Por completar',88);
          const count = Math.max(left.length,right.length);
          for(let i=0;i<count;i++) {
            if(i===0 || y+5>230) {
              ensure(12); pdf.setFont('helvetica','bold'); pdf.setFontSize(8); pdf.setTextColor(105,115,130);
              pdf.text(a.toUpperCase(),14,y); pdf.text(c.toUpperCase(),111,y); y+=5;
            }
            pdf.setFont('helvetica','bold'); pdf.setFontSize(10); pdf.setTextColor(12,34,65);
            if(left[i]) pdf.text(left[i],14,y);
            if(right[i]) pdf.text(right[i],111,y);
            y+=4.5;
          }
          y+=2;
        };

        pdf.setFont('helvetica','bold');
        pdf.setFontSize(17);
        pdf.setTextColor(12,34,65);
        const heading = pdf.splitTextToSize(titles[doc],188);
        pdf.text(heading,14,y);
        y += heading.length*7 + 4;

        pair('Folio de venta',sale.folio,'Fecha de emisión',date);
        section('01 / IDENTIFICACIÓN DEL CLIENTE');
        pair(extra.clientType === 'Empresa' ? 'Razón social' : 'Nombre completo',sale.buyer_name,'RUT',rutFormat(sale.buyer_rut));
        pair('Dirección',sale.buyer_address,'Tipo de cliente',extra.clientType);
        if(extra.clientType === 'Empresa') pair('Representante legal',extra.representative,'RUT representante',rutFormat(extra.representativeRut));
        pair('Correo',extra.email,'Teléfono',sale.buyer_phone);

        if(doc !== 1) {
          section('02 / VEHÍCULO ASOCIADO');
          pair('Marca / Modelo',vehicle.model,'Año / Patente',
            `${extra.year || 'Por confirmar'} / ${vehicle.plate}`);
        }

        if(doc === 0) {
          section('03 / CONDICIONES COMERCIALES');
          pair('Precio vehículo',money(sale.real_sale_price),'Transferencia adicional',money(transfer));
          paragraph('Transferencia: ' + (sale.transfer_mode === 'included' ? 'Incluida en el precio' : sale.transfer_mode === 'direct' ? 'Gestionada directamente' : sale.transfer_mode === 'separate' ? 'Cobro separado' : 'Por confirmar') + ' | Total operación: ' + money(total));
          section('04 / DETALLE DE PAGOS');
          if(!payments.length) paragraph('Sin pagos registrados.');
          payments.forEach((p,i) => paragraph((extra['payment_'+(p.id || i)] || 'Sin asignar') + ' · ' + paymentLabel(p.method) + ' · ' + money(p.amount) + ' · ' + (p.verified ? 'Verificado' : 'Pendiente de verificación')));
          pair('Pagos registrados',money(registered),'Pagos verificados',money(received));
          pair('Pendientes de verificación',money(unverified),'Saldo por cubrir',money(balance));
          if(registered>total) paragraph('Exceso registrado: '+money(registered-total));
          paragraph(extra.conditions || sale.terms ||
            'Entrega y condiciones por coordinar.');
        }

        if(doc === 1) {
          section('02 / DECLARACIÓN DEL CLIENTE');
          paragraph('Declaro, para efectos de la evaluación de la operación, la siguiente información sobre mi condición de persona expuesta políticamente (PEP) y los vínculos que corresponda informar conforme a la normativa aplicable.');
          pair('Condición personal',extra.pep,'Vínculo con PEP',extra.link);
          paragraph('Cargo, entidad, vínculo y período: '+(extra.pepDetail || '________________'));
          paragraph('Me comprometo a proporcionar información veraz y aclarar los antecedentes necesarios.');
        }

        if(doc === 2) {
          section('03 / ORIGEN DE LOS RECURSOS');
          pair('Monto de la operación',money(total),'Aporte propio previsto',extra.ownFunds);
          pair('Fuente del aporte',extra.source,'Financiamiento previsto',extra.finance);
          paragraph('Detalle y antecedentes: '+(extra.fundsDetail || '________________'));
          paragraph('Declaro que los antecedentes proporcionados son veraces y que los recursos aportados tienen origen lícito.');
        }

        if(doc === 3) {
          section('03 / DECISIÓN DEL CLIENTE');
          pair('Seguro voluntario ofrecido',extra.insurance,'Decisión',extra.decision);
          paragraph('Si marco la opción de no contratación, declaro haber recibido información sobre el seguro voluntario individualizado y decido libremente no contratarlo por intermedio de CARWIN.');
          paragraph('Esta decisión no afecta seguros legalmente obligatorios, exigencias contractuales de financiamiento ni los derechos y garantías que me correspondan.');
        }

        if(doc === 4) {
          section('03 / CONTROL DE ENTREGA');
          pair('Fecha y hora',extra.delivery,'Kilometraje real',extra.km);
          pair('Llaves entregadas',extra.keys,'Documentación',extra.documents);
          pair('Accesorios',extra.accessories,'Observaciones',extra.observations);
          paragraph('Las partes dejan constancia de la entrega material del vehículo y de los elementos indicados, sin limitar los derechos legales del comprador.');
        }

        ensure(0);

        pdf.setDrawColor(100,110,125);
        pdf.setLineWidth(.3);
        pdf.line(18,245,94,245);
        pdf.line(120,245,198,245);
        pdf.setFontSize(9);
        pdf.setTextColor(12,34,65);
        pdf.text('Firma cliente / declarante',56,250,{align:'center'});
        pdf.text('Firma representante CARWIN',159,250,{align:'center'});

        footer();
      });

      if(preview) {
        const url = URL.createObjectURL(pdf.output('blob'));
        const win = window.open(url,'_blank');
        if(!win) {
          URL.revokeObjectURL(url);
          throw new Error('Permite ventanas emergentes para ver el PDF.');
        }
        setTimeout(()=>URL.revokeObjectURL(url),120000);
      } else {
pdf.save(`CARWIN_Documentos_${normalize(sale.folio || vehicle.plate)}.pdf`);
      }
    } catch(e) {
      setError(e instanceof Error ? e.message : 'No se pudo generar el PDF.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="documentos-pro">
      <style>{`
        .documentos-pro{color:white;background:#080E19;padding:16px;border-radius:16px}
        .documentos-pro *{box-sizing:border-box}
        .documentos-pro .dp-panel{background:#141E2E;border:1px solid #D6AD54;border-radius:14px;padding:16px;margin:14px 0}
        .documentos-pro .dp-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:14px}
        .documentos-pro input:not([type=checkbox]),.documentos-pro select{width:100%;padding:12px;background:#080E19;color:white;border:1px solid #B4BCC8;border-radius:8px;margin-top:6px;font-size:16px}
        .documentos-pro button{background:#0055FF;color:white;border:0;border-radius:10px;padding:14px;font-weight:700;font-size:15px;cursor:pointer}
        .documentos-pro button:disabled{opacity:.45;cursor:default}
        .documentos-pro label{display:block;color:#E1E8F5}
        .documentos-pro h3{color:#D6AD54;margin:0 0 14px}
        .documentos-pro .dp-actions{display:flex;gap:12px;flex-wrap:wrap}
      `}</style>

      <img src="/assets/images/Logo_Oficial.jpeg"
        alt="CARWIN" style={{width:240,maxWidth:'100%'}}/>
      <h2>DOCUMENTOS PRO 1.1</h2>
      <p style={{color:'#D6AD54'}}>Documentación comercial PREMIUM</p>
      <p>Modo de prueba · Solo lectura · Sin cambios en las ventas</p>

      <div className="dp-panel">
        <h3>01 · Buscar operación</h3>
        <input placeholder="Patente, RUT, nombre o folio"
          value={query} onChange={e=>setQuery(e.target.value)}/>
        <select value={saleId} onChange={e=>{
          setSaleId(e.target.value);
          const nextSale = sales.find(s=>s.id===e.target.value);
          const v = vehicles.find(v=>v.id===nextSale?.vehicle_id);
          const defaults = {year: v?.model.match(/\b(?:19|20)\d{2}\b/g)?.slice(-1)[0] || '', km: v ? String(v.kilometers ?? '') : ''};
          setExtra({...defaults,...drafts.get(e.target.value)});
          setError('');
        }}>
          <option value="">Seleccionar venta</option>
          {results.map(s=>{
            const v=vehicles.find(v=>v.id===s.vehicle_id);
            return <option key={s.id} value={s.id}>
              {s.folio} · {v?.plate} · {s.buyer_name}
            </option>;
          })}
        </select>
        <p>{results.length} operaciones encontradas</p>
      </div>

      {sale && !vehicle && <p>Vehículo asociado no disponible.</p>}

      {sale && vehicle && <>
        <div className="dp-panel">
          <h3>02 · Datos recuperados de CONTROL</h3>
          <div className="dp-grid">
            <div>Cliente: <strong>{sale.buyer_name}</strong></div>
            <div>RUT: <strong>{rutFormat(sale.buyer_rut)}</strong></div>
            <div>Vehículo: <strong>{vehicle.model}</strong></div>
            <div>Patente: <strong>{vehicle.plate}</strong></div>
            <div>Precio: <strong>{money(sale.real_sale_price)}</strong></div>
            <div>Pagos verificados: <strong>{money(received)}</strong></div>
            <div>Pagos registrados: <strong>{money(registered)}</strong></div>
            <div>Por verificar: <strong>{money(unverified)}</strong></div>
            <div>Saldo por cubrir: <strong style={{color:balance ? '#FF8090' : '#00C853'}}>{money(balance)}</strong></div>
            <div>Dirección: <strong>{sale.buyer_address || 'Por completar'}</strong></div>
          </div>
        </div>

        <div className="dp-panel">
          <h3>03 · Seleccionar documentos</h3>
          {titles.map((title,i)=>
            <label key={title} style={{padding:'12px 0'}}>
              <input type="checkbox" checked={selected.includes(i)}
                onChange={e=>setSelected(old=>e.target.checked
                  ? [...old,i].sort((a,b)=>a-b)
                  : old.filter(n=>n!==i))}/>
              {' '}{title}
            </label>
          )}
        </div>

        <div className="dp-panel">
          <h3>04 · Completar información adicional</h3>
          <div className="dp-grid">
            {choice('clientType','Tipo de cliente',['Persona natural','Empresa'])}
            {extra.clientType === 'Empresa' && <>{field('representative','Representante legal')}{field('representativeRut','RUT representante')}</>}
            {field('email','Correo electrónico')}
            {field('year','Año del vehículo')}
            {selected.includes(0)&&field('conditions','Condiciones especiales')}
            {selected.includes(0)&&payments.map((p,i)=><div key={p.id || i}>{choice('payment_'+(p.id || i),paymentLabel(p.method)+' · '+money(p.amount),['Vehículo','Transferencia vehicular','Mixto','Otro'])}</div>)}
            {selected.includes(1)&&<>
              {choice('pep','Condición PEP',['Sí','No'])}
              {choice('link','Vínculo con PEP',['Sí','No'])}
              {field('pepDetail','Cargo, entidad y período')}
            </>}
            {selected.includes(2)&&<>
              {field('ownFunds','Aporte propio previsto')}
              {choice('source','Origen de fondos',['Remuneraciones','Ahorros','Venta de bienes','Otro'])}
              {field('finance','Financiamiento previsto')}
              {field('fundsDetail','Detalle del origen')}
            </>}
            {selected.includes(3)&&<>
              {field('insurance','Seguro ofrecido')}
              {choice('decision','Decisión del cliente',['No contratar por intermedio de CARWIN','Pendiente'])}
            </>}
            {selected.includes(4)&&<>
              {field('delivery','Fecha y hora efectiva de entrega')}
              {field('km','Kilometraje al entregar')}
              {choice('keys','Llaves entregadas',['1','2','Otra'])}
              {choice('documents','Documentación',['Entregada','Pendiente'])}
              {field('accessories','Accesorios')}
              {field('observations','Observaciones')}
            </>}
          </div>
        </div>

        <div className="dp-panel">
          <h3>05 · Generar documentación</h3>
          <div className="dp-actions">
            <button disabled={busy||!selected.length}
              onClick={()=>void generate(true)}>Vista previa</button>
            <button disabled={busy||!selected.length}
              style={{background:'#00A650'}}
              onClick={()=>void generate(false)}>
              Descargar PDF ({selected.length})
            </button>
          </div>
          {busy&&<p>Generando documentos...</p>}
          {error&&<p style={{color:'#FF8090'}}>{error}</p>}
        </div>
      </>}
    </section>
  );
}