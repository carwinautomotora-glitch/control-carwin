import { readSheet } from 'read-excel-file/browser';

type Row = unknown[];
async function detectarPeriodo(file: File): Promise<string> {
  const meses = [
    'enero', 'febrero', 'marzo', 'abril',
    'mayo', 'junio', 'julio', 'agosto',
    'septiembre', 'octubre', 'noviembre', 'diciembre',
  ];

  const hojas = [
    'Balance activo $',
    'Cta Cte R. Araya',
  ];

  const fechas = new Set<string>();

  for (const hoja of hojas) {
    let filas: Row[];

    try {
      filas = await readSheet(file, hoja);
    } catch {
      continue;
    }

    for (const fila of filas.slice(0, 12)) {
      for (const celda of fila) {
        if (typeof celda !== 'string') continue;

        const texto = celda.toLowerCase();

        const match = texto.match(
          /(\d{1,2})\s+(?:de\s+)?(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)\s+(?:(?:de|del)\s+)?(\d{4})/
        );

        if (!match) continue;

        const dia = Number(match[1]);
        const mes = meses.indexOf(match[2]) + 1;
        const anio = Number(match[3]);

        const ultimoDia = new Date(
          Date.UTC(anio, mes, 0)
        ).getUTCDate();

        if (dia !== ultimoDia) continue;

        fechas.add(
          `${anio}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`
        );
      }
    }
  }

  if (fechas.size !== 1) {
    throw new Error(
      'No se pudo identificar un cierre contable único.'
    );
  }

  return [...fechas][0];
}
const normalizar = (v: unknown) =>
  String(v ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toUpperCase();

function numero(v: unknown): number {
  if (v === null || v === undefined || v === '') return 0;
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  throw new Error(`Valor contable inválido: ${String(v)}`);
}

export interface CuentaContable {
  account_code: string;
  account_name: string;
  asset: number;
  liability: number;
  expense: number;
  income: number;
  debe: number;
  haber: number;
}

export async function leerBalance(file: File) {
  if (!file.name.toLowerCase().endsWith('.xlsx')) {
    throw new Error('Selecciona un archivo Excel .xlsx');
  }

  if (file.size > 10 * 1024 * 1024) {
    throw new Error('El archivo supera los 10 MB.');
  }

  const periodo = await detectarPeriodo(file);
const rows: Row[] = await readSheet(file, 'BALANCE');

  const columnas = [
    'CUENTA', 'DEBE', 'HABER',
    'SALDO DEUDOR', 'SALDO ACREEDOR',
    'ACTIVO', 'PASIVO', 'PERDIDAS', 'GANANCIAS',
  ];

  const encabezado = rows.findIndex(row =>
    columnas.every(c => row.map(normalizar).includes(c))
  );

  if (encabezado < 0) {
    throw new Error('Formato de balance no reconocido.');
  }

  const headers = rows[encabezado].map(normalizar);
  const idx = (nombre: string) => headers.indexOf(nombre);
const filaSumas = rows
  .slice(encabezado + 1)
  .find(row => normalizar(row[idx('CUENTA')]) === 'SUMAS');

if (!filaSumas) {
  throw new Error('No se encontró la fila Sumas del balance.');
}

const filasCuentas = rows
  .slice(encabezado + 1)
  .filter(row =>
    /^\d{7}\s*-\s*(.+)$/.test(
      String(row[idx('CUENTA')] ?? '').trim()
    )
  );

for (const columna of columnas.slice(1)) {
  const calculado = filasCuentas.reduce(
    (total, row) => total + numero(row[idx(columna)]),
    0
  );

  const oficial = numero(filaSumas[idx(columna)]);

  if (Math.abs(calculado - oficial) > 0.01) {
    throw new Error(
      `Los totales del Excel no coinciden en ${columna}.`
    );
  }
}
  const cuentas: CuentaContable[] = [];
  const codigos = new Set<string>();

  for (const row of rows.slice(encabezado + 1)) {
    const texto = String(row[idx('CUENTA')] ?? '').trim();
    const match = texto.match(/^(\d{7})\s*-\s*(.+)$/);

    if (!match) continue;

    const [, codigo, nombre] = match;

    if (codigos.has(codigo)) {
      throw new Error(`Cuenta duplicada: ${codigo}`);
    }

    codigos.add(codigo);

    let activo = numero(row[idx('ACTIVO')]);
    let pasivo = numero(row[idx('PASIVO')]);

    if (codigo.startsWith('12042')) {
      activo -= pasivo;
      pasivo = 0;
    }

    cuentas.push({
      account_code: codigo,
      account_name: nombre,
      asset: activo,
      liability: pasivo,
      expense: numero(row[idx('PERDIDAS')]),
      income: numero(row[idx('GANANCIAS')]),
      debe: numero(row[idx('DEBE')]),
      haber: numero(row[idx('HABER')]),
    });
  }

  if (!cuentas.length) {
    throw new Error('No se encontraron cuentas contables.');
  }

  const debe = cuentas.reduce((s, c) => s + c.debe, 0);
  const haber = cuentas.reduce((s, c) => s + c.haber, 0);

  if (Math.abs(debe - haber) > 0.01) {
    throw new Error('El balance no cuadra: Debe y Haber son distintos.');
  }

  const activos = cuentas.reduce((s, c) => s + c.asset, 0);

  const pasivos = cuentas
    .filter(c => !c.account_code.startsWith('3'))
    .reduce((s, c) => s + c.liability, 0);

  const ingresos = cuentas.reduce((s, c) => s + c.income, 0);
  const gastos = cuentas.reduce((s, c) => s + c.expense, 0);
const patrimonioContable = cuentas
  .filter(c => c.account_code.startsWith('3'))
  .reduce((s, c) => s + c.liability, 0);

const diferenciaContable =
  activos - pasivos - patrimonioContable - (ingresos - gastos);

if (Math.abs(diferenciaContable) > 0.01) {
  throw new Error(
    `La ecuación contable presenta una diferencia de $${diferenciaContable.toLocaleString('es-CL')}.`
  );
}
  const costoVenta = cuentas.find(
    c => c.account_code === '5101071'
  )?.expense ?? 0;

  return {
    archivo: file.name,
periodo,
    cuentas,
    debe,
    haber,
    activos,
    pasivos,
    patrimonio: activos - pasivos,
    ingresos,
    gastos,
    costoVenta,
    resultado: ingresos - gastos,
    banco: cuentas.find(
      c => c.account_code === '1101020'
    )?.asset ?? 0,
    inventario: cuentas.find(
      c => c.account_code === '1108001'
    )?.asset ?? 0,
    deudaSocio: cuentas.find(
      c => c.account_code === '2106009'
    )?.liability ?? 0,
  };
}