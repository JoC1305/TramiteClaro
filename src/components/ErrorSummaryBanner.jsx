import React, { useEffect, useRef } from 'react';
import { AlertTriangle, ArrowRight, XCircle } from 'lucide-react';

export function ErrorSummaryBanner({ errors, onFocusField, focusOnUpdate = true }) {
  const bannerRef = useRef(null);

  // Al aparecer errores, llevar el foco al banner para que lectores de pantalla lo anuncien de inmediato
  useEffect(() => {
    if (focusOnUpdate && errors && Object.keys(errors).length > 0 && bannerRef.current) {
      bannerRef.current.focus();
    }
  }, [errors, focusOnUpdate]);

  if (!errors || Object.keys(errors).length === 0) return null;

  const errorKeys = Object.keys(errors);

  return (
    <div
      ref={bannerRef}
      tabIndex={-1}
      role="alert"
      aria-live="assertive"
      aria-labelledby="error-summary-heading"
      className="mb-6 p-4 sm:p-5 rounded-2xl bg-rose-50 border-4 border-rose-600 text-rose-950 shadow-lg focus:outline-none focus:ring-4 focus:ring-rose-400"
    >
      <div className="flex items-start gap-3">
        <XCircle className="w-7 h-7 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-2 flex-1">
          <h2 id="error-summary-heading" className="text-lg font-black text-rose-900 leading-tight">
            Hay {errorKeys.length} {errorKeys.length === 1 ? 'error que requiere' : 'errores que requieren'} tu atención antes de continuar:
          </h2>
          <p className="text-xs sm:text-sm font-medium text-rose-900">
            Revisa las siguientes indicaciones y pulsa sobre cada enlace para ir directamente al campo correspondiente:
          </p>

          <ul className="space-y-1.5 pt-1">
            {errorKeys.map((key) => {
              const err = errors[key];
              return (
                <li key={key} className="flex items-start gap-2">
                  <ArrowRight className="w-4 h-4 text-rose-700 shrink-0 mt-1" aria-hidden="true" />
                  <div>
                    <button
                      type="button"
                      onClick={() => onFocusField(key)}
                      className="font-black text-rose-800 underline hover:text-rose-900 text-left text-sm"
                    >
                      {err.fieldLabel || key}:
                    </button>{' '}
                    <span className="text-xs sm:text-sm text-rose-900 font-medium">
                      {err.message}
                    </span>
                    {err.howToFix && (
                      <span className="block text-xs text-rose-700 italic font-normal mt-0.5">
                        💡 Cómo resolver: {err.howToFix}
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}
