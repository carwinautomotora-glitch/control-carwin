    <div className="calc-tabs">
      <button className={mode === 'absorb' ? 'active' : ''} onClick={() => setMode('absorb')}>A. CARWIN absorbe el costo</button>
      <button className={mode === 'surcharge' ? 'active' : ''} onClick={() => setMode('surcharge')}>B. CARWIN recibe un monto neto</button>
    </div>
    <div className="calc-grid">
      <label className="calc-field"><span>{mode === 'absorb' ? 'Monto cobrado con tarjeta' : 'Monto neto que CARWIN quiere recibir'}</span><input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="$0" /></label>
      <label className="calc-field"><span>Porcentaje de comisión (%)</span><input type="number" step="0.1" value={feeRate} onChange={(e) => setFeeRate(e.target.value)} /></label>
    </div>
    {amt > 0 && <div className="calc-result">
      {mode === 'absorb' ? <>
        <div className="calc-result-row"><span>Monto original cobrado</span><strong>{money(amt)}</strong></div>
        <div className="calc-result-row warn"><span>Comisión ({formatPercent(r)})</span><strong>-{money(fee)}</strong></div>
        <div className="calc-result-row total"><span>Neto final recibido</span><strong>{money(netReceived)}</strong></div>
      </> : <>
        <div className="calc-result-row"><span>Monto neto deseado</span><strong>{money(amt)}</strong></div>
        <div className="calc-result-row warn"><span>Comisión ({formatPercent(r)})</span><strong>{money(grossNeeded * (r / 100))}</strong></div>
        <div className="calc-result-row"><span>Adicional necesario al cliente</span><strong>+{money(surcharge)}</strong></div>
        <div className="calc-result-row highlight"><span>Total a cobrar (bruto)</span><strong>{money(grossNeeded)}</strong></div>
        <div className="calc-result-row total"><span>Neto final recibido</span><strong>{money(amt)}</strong></div>
      </>}
    </div>}
    <div className="calc-note"><Info size={16} /> El escenario de recargo es solo una simulación. No se aplica automáticamente al cliente sin validación comercial.</div>
  </div>;
}

function TransferCalculator({ taxRate, fixedCost }: { taxRate: number; fixedCost: number }) {
  const [salePrice, setSalePrice] = useState('');
  const [fiscalValue, setFiscalValue] = useState('');
  const [taxPercent, setTaxPercent] = useState(taxRate.toString());
  const [extraCosts, setExtraCosts] = useState(fixedCost.toString());
  const [whoPays, setWhoPays] = useState<'buyer' | 'seller' | 'carwin' | 'shared'>('buyer');
  const sp = Number(salePrice) || 0;
  const fv = Number(fiscalValue) || 0;
  const base = Math.max(sp, fv);
  const tp = Number(taxPercent) || 0;
  const ec = Number(extraCosts) || 0;
  const tax = base * (tp / 100);
  const total = tax + ec;
  return <div className="calc-card">
    <div className="calc-title"><ArrowRightLeft size={22} /><div><h3>Transferencia vehicular</h3><small>Estimación interna — no es tarifa legal oficial</small></div></div>
    <div className="calc-grid">
      <label className="calc-field"><span>Precio de venta</span><input type="number" value={salePrice} onChange={(e) => setSalePrice(e.target.value)} placeholder="$0" /></label>
      <label className="calc-field"><span>Tasación fiscal</span><input type="number" value={fiscalValue} onChange={(e) => setFiscalValue(e.target.value)} placeholder="$0" /></label>
      <label className="calc-field"><span>Impuesto (%)</span><input type="number" step="0.1" value={taxPercent} onChange={(e) => setTaxPercent(e.target.value)} /></label>
      <label className="calc-field"><span>Gastos adicionales (CLP)</span><input type="number" value={extraCosts} onChange={(e) => setExtraCosts(e.target.value)} placeholder="$0" /></label>
      <label className="calc-field"><span>¿Quién asume el costo?</span><select value={whoPays} onChange={(e) => setWhoPays(e.target.value as 'buyer' | 'seller' | 'carwin' | 'shared')}><option value="buyer">Comprador</option><option value="seller">Vendedor</option><option value="carwin">CARWIN</option><option value="shared">Compartido</option></select></label>
    </div>
    {base > 0 && <div className="calc-result">
      <div className="calc-result-row"><span>Base imponible (mayor valor)</span><strong>{money(base)}</strong></div>
      <div className="calc-result-row warn"><span>Impuesto ({formatPercent(tp)})</span><strong>{money(tax)}</strong></div>
      <div className="calc-result-row"><span>Gastos adicionales</span><strong>{money(ec)}</strong></div>
      <div className="calc-result-row total"><span>Costo estimado total</span><strong>{money(total)}</strong></div>
      <div className="calc-result-row"><span>Asume el costo</span><strong>{whoPays === 'buyer' ? 'Comprador' : whoPays === 'seller' ? 'Vendedor' : whoPays === 'carwin' ? 'CARWIN' : 'Compartido'}</strong></div>
    </div>}
    <div className="calc-disclaimer">Los {money(fixedCost)} son una estimación interna de CARWIN y pueden modificarse. No presentar como tarifa legal oficial.</div>
  </div>;
}

function ConsignmentContractModal({ vehicle, onClose }: { vehicle: Vehicle; onClose: () => void }) {
  const [ownerName, setOwnerName] = useState('');
  const [ownerRut, setOwnerRut] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('');
  const [ownerAddress, setOwnerAddress] = useState('');
  const [minimumPrice, setMinimumPrice] = useState(String(vehicle.agreed_price || 0));
  const [publication, setPublication] = useState(String(vehicle.sale_price || 0));
  const [start, setStart] = useState(todayChile());
  const [terms, setTerms] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const ref = useRef<HTMLDivElement>(null);
  const kind = vehicle.vehicle_type === 'physical_consignment' ? 'Consignación física' : 'Consignación virtual';
  const valid = !!(start && Number(minimumPrice)>0 && Number(publication)>0 && vehicle.vehicle_type !== 'own');
  const draft = !ownerName.trim() || !ownerRut.trim() || Number(publication)<Number(minimumPrice);
  const generate = async (print: boolean) => {
    if (!valid || !ref.current) return;
    const printWindow = print ? window.open('about:blank', '_blank') : null;
    setBusy(true); setError('');
    try {
      await document.fonts.ready;
      const logo = ref.current.querySelector('img'); if (!logo) throw new Error('Logo'); await logo.decode();
      const lc = document.createElement('canvas'); lc.width=logo.naturalWidth; lc.height=logo.naturalHeight; const ctx=lc.getContext('2d'); if(!ctx) throw new Error('Logo'); ctx.drawImage(logo,0,0); const data=lc.toDataURL('image/png');
      const canvas = await html2canvas(ref.current,{scale:2,backgroundColor:'#ffffff',useCORS:true,onclone:async doc=>{const paper=doc.querySelector<HTMLElement>('.cw-contract-paper'); if(!paper) throw new Error('Documento'); paper.style.width='760px'; const img=paper.querySelector('img'); if(!img) throw new Error('Logo'); img.src=data; await img.decode(); img.style.width='210px'; img.style.height=`${210*logo.naturalHeight/logo.naturalWidth}px`;}});
      const pdf=new jsPDF({orientation:'portrait',unit:'mm',format:'letter'});
      const w=195, h=canvas.height*w/canvas.width, ratio=Math.min(1,258/h);
      pdf.addImage(canvas.toDataURL('image/png'),'PNG',(215.9-w*ratio)/2,10,w*ratio,h*ratio);
      const filename=`contrato-consignacion-${vehicle.plate || vehicle.id}.pdf`;
      if(print && printWindow && !printWindow.closed){pdf.autoPrint(); printWindow.location.href=String(pdf.output('bloburl'));} else {pdf.save(filename); if(print) setError('Ventana bloqueada: abre el PDF descargado para imprimir.');}
    } catch {printWindow?.close(); setError('No se pudo generar el contrato. Intenta nuevamente.');} finally {setBusy(false);}
  };
  return <Modal title="Contrato de consignación" onClose={onClose} wide>
    <div className="form-grid contract-form">
      <Field label="Nombre del propietario" required><input value={ownerName} onChange={e=>setOwnerName(e.target.value)}/></Field>
      <Field label="RUT" required><input value={ownerRut} onChange={e=>setOwnerRut(e.target.value)}/></Field>
      <Field label="Teléfono"><input value={ownerPhone} onChange={e=>setOwnerPhone(e.target.value)}/></Field>
      <Field label="Dirección"><input value={ownerAddress} onChange={e=>setOwnerAddress(e.target.value)}/></Field>
      <Field label="Valor acordado para propietario" required><input type="number" min="1" value={minimumPrice} onChange={e=>setMinimumPrice(e.target.value)}/></Field>
      <Field label="Precio de publicación" required><input type="number" min="1" value={publication} onChange={e=>setPublication(e.target.value)}/></Field>
      <Field label="Fecha de inicio" required><input type="date" value={start} onChange={e=>setStart(e.target.value)}/></Field>
      <Field label="Observaciones adicionales"><textarea rows={2} maxLength={240} value={terms} onChange={e=>setTerms(e.target.value)}/></Field>
    </div>
    <style>{`.cw-contract-paper{background:white;color:#102b4f;padding:24px;box-sizing:border-box;font-size:14px;line-height:1.4;border-radius:8px;overflow-wrap:anywhere}.cw-contract-paper h3{color:#102b4f;margin:12px 0;font-size:23px}.cw-contract-paper h4{background:#eef3f8;color:#102b4f;border-left:4px solid #c9a34c;padding:6px 9px;margin:12px 0 6px;font-size:14px}.cw-contract-paper p{margin:5px 0;color:#102b4f}.cw-contract-paper .cw-grid{display:grid;grid-template-columns:1fr 1fr;gap:5px 18px}.cw-contract-paper small{display:block;color:#536b83}.cw-contract-paper b{color:#102b4f}.cw-contract-paper .cw-head{display:flex;align-items:center;gap:16px;background:#0a1d35;padding:14px;border-bottom:4px solid #d5ad52;border-radius:5px}.cw-contract-paper .cw-head img{width:210px;height:auto}.cw-contract-paper .cw-head strong{color:white;font-size:21px}.cw-contract-paper .cw-head p{color:#e2c982}.cw-contract-paper .cw-sign{display:grid;grid-template-columns:1fr 1fr;gap:40px;margin:65px 0 15px;text-align:center}.cw-contract-paper .cw-sign div{border-top:2px solid #24364b;padding-top:7px}.cw-contract-paper footer{background:#102b4f;color:#e2c982;text-align:center;padding:8px}`}</style>
    <div ref={ref} className="cw-contract-paper">
      <div className="cw-head"><img src="/assets/images/Logo_Oficial.jpeg" alt="CARWIN"/><div><strong>CARWIN SpA</strong><p>www.carwin.cl · Vitacura, Santiago</p></div></div>
      <h3>CONTRATO DE CONSIGNACIÓN VEHICULAR</h3>{draft && <p style={{fontWeight:700}}>BORRADOR · Pendiente de revisión</p>}<p>Vitacura · {start || 'Fecha por definir'}</p>
      <h4>01 / DATOS DEL CONSIGNANTE</h4><div className="cw-grid"><div><small>Nombre</small><b>{ownerName || 'Por completar'}</b></div><div><small>RUT</small><b>{ownerRut || 'Por completar'}</b></div><div><small>Dirección</small><b>{ownerAddress || 'Por completar'}</b></div><div><small>Teléfono</small><b>{ownerPhone || 'Por completar'}</b></div></div>
      <h4>02 / VEHÍCULO</h4><div className="cw-grid"><div><small>Modelo</small><b>{vehicle.model}</b></div><div><small>Patente</small><b>{vehicle.plate}</b></div><div><small>Kilómetros / color</small><b>{vehicle.kilometers.toLocaleString('es-CL')} · {vehicle.color}</b></div><div><small>Modalidad</small><b>{vehicle.vehicle_type==='own'?'No corresponde':kind}</b></div></div>
      <h4>03 / ACUERDO COMERCIAL</h4><div className="cw-grid"><div><small>Valor acordado para el propietario</small><b>{money(Number(minimumPrice)||0)}</b></div><div><small>Precio de publicación</small><b>{money(Number(publication)||0)}</b></div></div>
      <p>El consignante autoriza a CARWIN SpA a publicar y gestionar la venta del vehículo. Toda modificación del valor acordado para el propietario requerirá su autorización. La liquidación se efectuará una vez recibidos y verificados los fondos de la venta y cumplidas las condiciones acordadas.</p>
      <h4>04 / PLAZO Y COSTO DE GESTIÓN POR RETIRO ANTICIPADO</h4><p>El plazo mínimo de consignación será de 60 días corridos desde la fecha de inicio. Si el consignante solicita voluntariamente el retiro antes de cumplirse dicho plazo, deberá pagar $100.000 más IVA ($119.000), como recuperación parcial de los costos de preparación, gestión comercial, publicación, estacionamiento cuando corresponda y administración. Cumplidos los 60 días, no se aplicará este cobro por retiro anticipado.</p>
      <p>El consignante declara estar facultado para disponer del vehículo e informar sus antecedentes y limitaciones. CARWIN se compromete a gestionar la comercialización conforme a la modalidad acordada. En consignación virtual, el vehículo permanece bajo custodia del propietario.</p>
      {terms.trim() && <p><b>Observaciones:</b> {terms}</p>}
      <div className="cw-sign"><div>Firma del consignante</div><div>Firma CARWIN SpA</div></div><footer>Gracias por confiar en CARWIN · www.carwin.cl</footer>
    </div>
    <p className="muted">Los datos editados se aplican al documento; no modifican el stock ni se guardan en la base de datos.</p>
    {(!ownerName.trim() || !ownerRut.trim()) && <p style={{color:'#ffdc78'}}>Falta nombre o RUT del consignante. Puedes imprimir un borrador.</p>}
    {Number(publication)<Number(minimumPrice) && <p style={{color:'#ffdc78'}}>Atención: el precio de publicación es inferior al valor acordado para el propietario. Revisa los valores antes de firmar.</p>}
    {error && <p role="alert">{error}</p>}
    <div className="form-actions"><button className="secondary-button" onClick={()=>void generate(true)} disabled={!valid||busy}>Imprimir contrato</button><button className="primary-button" onClick={()=>void generate(false)} disabled={!valid||busy}>Descargar contrato PDF</button><button className="secondary-button" onClick={onClose}>Cerrar</button></div>
  </Modal>;
}

function Field({ label, children, required }: { label: string; children: ReactNode; required?: boolean }) { return <label className="field"><span>{label}{required && <em> *</em>}</span>{children}</label>; }
function Modal({ title, children, onClose, wide = false }: { title: string; children: ReactNode; onClose: () => void; wide?: boolean }) { return <div className="modal-backdrop" onMouseDown={onClose}><div className={`modal ${wide ? 'wide' : ''}`} onMouseDown={(event) => event.stopPropagation()}><div className="modal-header"><div><p className="eyebrow">CARWIN</p><h3>{title}</h3></div><button className="icon-button" onClick={onClose}><X size={19} /></button></div>{children}</div></div>; }

export default App;