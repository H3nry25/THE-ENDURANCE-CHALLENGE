import { z } from 'zod';

export function isValidEcuadorianId(cedula: string): boolean {
  if (!/^\d{10}$/.test(cedula)) return false;
  const province = parseInt(cedula.substring(0, 2), 10);
  if (province < 1 || (province > 24 && province !== 30)) return false;
  const thirdDigit = parseInt(cedula[2], 10);
  if (thirdDigit >= 6) return false;

  const coefficients = [2, 1, 2, 1, 2, 1, 2, 1, 2];
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    let val = parseInt(cedula[i], 10) * coefficients[i];
    if (val >= 10) val -= 9;
    sum += val;
  }
  const expected = (10 - (sum % 10)) % 10;
  return expected === parseInt(cedula[9], 10);
}

export type Modalidad = '100x100' | '50x100';

export const MODALITY_PRICES: Record<Modalidad, number> = {
  '100x100': 15,
  '50x100': 10,
};

export const inscriptionSchema = z.object({
  nombres: z.string().trim().min(3, 'Ingresa nombres y apellidos completos').max(120),
  cedula: z
    .string()
    .trim()
    .refine(isValidEcuadorianId, 'La cédula ecuatoriana no es válida'),
  telefono: z
    .string()
    .trim()
    .regex(/^09\d{8}$/, 'El teléfono debe tener formato 09XXXXXXXX'),
  correo: z
    .string()
    .trim()
    .email('Correo inválido')
    .optional()
    .or(z.literal(''))
    .transform((v) => (v ? v : null)),
  modalidades: z
    .array(z.enum(['100x100', '50x100']))
    .min(1, 'Selecciona al menos una modalidad')
    .max(2)
    .transform((arr) => Array.from(new Set(arr))),
  categoria: z.enum(['Hombres', 'Mujeres']),
  talla: z.enum(['XS', 'S', 'M', 'L', 'XL']),
  acceptedTerms: z.literal(true, {
    errorMap: () => ({ message: 'Debes aceptar los términos y condiciones físicas' }),
  }),
});
