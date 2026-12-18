/**
 * Valida una cédula ecuatoriana de 10 dígitos usando el algoritmo oficial
 * de módulo 10 para personas naturales (tercer dígito < 6).
 */
export function validateEcuadorianId(cedula: string): { valid: boolean; message?: string } {
  const clean = cedula.trim();
  if (!clean) {
    return { valid: false, message: 'Ingresa tu número de cédula.' };
  }
  if (!/^\d{10}$/.test(clean)) {
    return { valid: false, message: 'La cédula debe tener exactamente 10 dígitos numéricos.' };
  }

  const province = parseInt(clean.substring(0, 2), 10);
  if (province < 1 || (province > 24 && province !== 30)) {
    return { valid: false, message: 'Código de provincia inválido en la cédula.' };
  }

  const thirdDigit = parseInt(clean[2], 10);
  if (thirdDigit >= 6) {
    return { valid: false, message: 'El tercer dígito no corresponde a una cédula natural.' };
  }

  const coefficients = [2, 1, 2, 1, 2, 1, 2, 1, 2];
  let sum = 0;

  for (let i = 0; i < 9; i++) {
    let value = parseInt(clean[i], 10) * coefficients[i];
    if (value >= 10) {
      value -= 9;
    }
    sum += value;
  }

  const expectedVerifier = (10 - (sum % 10)) % 10;
  const actualVerifier = parseInt(clean[9], 10);

  if (expectedVerifier !== actualVerifier) {
    return { valid: false, message: 'El dígito verificador de la cédula no es válido.' };
  }

  return { valid: true };
}

/**
 * Valida un número celular ecuatoriano en formato 09XXXXXXXX (10 dígitos).
 */
export function validateEcuadorianPhone(phone: string): { valid: boolean; message?: string } {
  const clean = phone.trim();
  if (!clean) {
    return { valid: false, message: 'Ingresa tu número de WhatsApp.' };
  }
  if (!/^09\d{8}$/.test(clean)) {
    return { valid: false, message: 'Debe empezar con 09 y tener 10 dígitos (ej. 0981662925).' };
  }
  return { valid: true };
}
