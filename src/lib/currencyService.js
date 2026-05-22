// Servicio para conversión USD/DOP con tasa configurable
class CurrencyService {
  constructor() {
    this.supportedCurrencies = ['USD', 'DOP']
    this.defaultRate = 58.5 // Tasa por defecto USD a DOP
    this.storageKey = 'exchangeRate'
  }

  // Obtener la tasa actual (desde localStorage o por defecto)
  getExchangeRate() {
    try {
      const stored = localStorage.getItem(this.storageKey)
      if (stored) {
        const rate = parseFloat(stored)
        return isNaN(rate) ? this.defaultRate : rate
      }
    } catch (error) {
      console.warn('Error al obtener tasa desde localStorage:', error)
    }
    return this.defaultRate
  }

  // Establecer nueva tasa de cambio
  setExchangeRate(rate) {
    try {
      const numRate = parseFloat(rate)
      if (isNaN(numRate) || numRate <= 0) {
        throw new Error('Tasa inválida')
      }
      
      localStorage.setItem(this.storageKey, numRate.toString())
      console.log(`Tasa de cambio actualizada: 1 USD = ${numRate} DOP`)
      return true
    } catch (error) {
      console.error('Error al establecer tasa de cambio:', error)
      return false
    }
  }

  // Convertir monto de una moneda a otra
  convertAmount(amount, fromCurrency, toCurrency) {
    if (fromCurrency === toCurrency) return amount
    
    const rate = this.getExchangeRate()
    
    if (fromCurrency === 'USD' && toCurrency === 'DOP') {
      return amount * rate
    } else if (fromCurrency === 'DOP' && toCurrency === 'USD') {
      return amount / rate
    }
    
    return amount // Si no es USD/DOP, retornar el monto original
  }

  // Resetear a tasa por defecto
  resetToDefault() {
    localStorage.removeItem(this.storageKey)
    return this.defaultRate
  }

  // Obtener información de monedas soportadas
  getSupportedCurrencies() {
    return this.supportedCurrencies
  }
}

// Crear instancia del servicio
const currencyService = new CurrencyService()

// Funciones de utilidad exportadas
export const getSupportedCurrencies = () => {
  return currencyService.getSupportedCurrencies()
}

export const formatCurrency = (amount, currency = 'USD') => {
  const formattedAmount = amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })
  
  if (currency === 'USD') {
    return `$${formattedAmount} USD`
  } else if (currency === 'DOP') {
    return `$${formattedAmount} DOP`
  }
  return `$${formattedAmount}`
}

// Funciones para configuración
export const getCurrentExchangeRate = () => {
  return currencyService.getExchangeRate()
}

export const setExchangeRate = (rate) => {
  return currencyService.setExchangeRate(rate)
}

export const resetExchangeRate = () => {
  return currencyService.resetToDefault()
}

export const convertAmount = (amount, fromCurrency, toCurrency) => {
  return currencyService.convertAmount(amount, fromCurrency, toCurrency)
}

// Exportar por defecto el servicio
export default currencyService
