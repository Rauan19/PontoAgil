import type { ListAgParams } from '@/api/agendamentos';
import {
  addCalendarDays,
  endOfMonth,
  endOfYear,
  formatDateShort,
  formatMonthYearPt,
  formatYearPt,
  startOfMonth,
  startOfWeekMonday,
  startOfYear,
  toISODateString,
} from '@/lib/format';

export type PeriodoVista = 'dia' | 'semana' | 'mes' | 'ano';

/** Parâmetros de listagem de agendamentos alinhados às abas Dia / Semana / Mês / Ano. */
export function agendamentoParamsPorPeriodo(vista: PeriodoVista, cursor: Date): ListAgParams {
  if (vista === 'dia') {
    return { data: toISODateString(cursor) };
  }
  if (vista === 'semana') {
    const ini = startOfWeekMonday(cursor);
    const fim = addCalendarDays(ini, 6);
    return { dataInicio: toISODateString(ini), dataFim: toISODateString(fim) };
  }
  if (vista === 'mes') {
    const ini = startOfMonth(cursor);
    const fim = endOfMonth(cursor);
    return { dataInicio: toISODateString(ini), dataFim: toISODateString(fim) };
  }
  const y = cursor.getFullYear();
  return {
    dataInicio: toISODateString(startOfYear(y)),
    dataFim: toISODateString(endOfYear(y)),
  };
}

export function deslocarCursorPeriodo(vista: PeriodoVista, cursor: Date, dir: -1 | 1): Date {
  if (vista === 'dia') return addCalendarDays(cursor, dir);
  if (vista === 'semana') return addCalendarDays(cursor, dir * 7);
  if (vista === 'mes') return new Date(cursor.getFullYear(), cursor.getMonth() + dir, 1);
  return new Date(cursor.getFullYear() + dir, 0, 1);
}

function formatDateNumericPt(d: Date): string {
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export function tituloPeriodoAgenda(vista: PeriodoVista, cursor: Date): string {
  if (vista === 'dia') return formatDateShort(cursor);
  if (vista === 'semana') {
    const ini = startOfWeekMonday(cursor);
    const fim = addCalendarDays(ini, 6);
    return `${formatDateNumericPt(ini)} – ${formatDateNumericPt(fim)}`;
  }
  if (vista === 'mes') return formatMonthYearPt(cursor);
  return formatYearPt(cursor.getFullYear());
}
