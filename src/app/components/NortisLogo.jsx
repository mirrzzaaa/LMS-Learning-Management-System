import React from 'react';

/**
 * Komponen NortisLogo 
 * @param {string} variant - 'green' (kotak ijo primary) atau 'white' (kotak putih). Default 'green'.
 * @param {string} size - Ukuran logo (lebar). Default 'h-16'.
 */
const NortisLogo = ({ variant = 'green', size = 'h-16' }) => {
  const colors = {
    primaryGreen: '#094F40', 
    gold: '#C59A35',
    white: '#FFFFFF',
  };

  const bgContainerColor = variant === 'white' ? colors.white : colors.primaryGreen;
  const circleColor = variant === 'white' ? colors.primaryGreen : colors.white;
  const arrowStemColor = variant === 'white' ? colors.primaryGreen : colors.white;

  return (
    <div 
      className={`${size} aspect-square rounded-tl-[40%] rounded-tr-[10%] rounded-bl-[10%] rounded-br-[40%] flex items-center justify-center shadow-lg overflow-hidden transition-all duration-300`}
      style={{ backgroundColor: bgContainerColor }} 
    >
      
      {/* Lingkaran Luar (Dipertebal ke 4.5px agar BOLD) */}
      <div 
        className="w-[75%] h-[75%] rounded-full border-[4.5px] flex items-center justify-center relative"
        style={{ borderColor: circleColor }} 
      >
        
        <svg 
          viewBox="0 0 24 24" 
          fill="none" 
          className="w-[60%] h-[60%]" 
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Batang Panah (Diagonal) - Dipertebal ke 4.5 agar BOLD */}
          <path 
            d="M5.5 18.5L18.5 5.5" 
            stroke={arrowStemColor} 
            strokeWidth="4.5"       
            strokeLinecap="round" 
            strokeLinejoin="round"
          />
          
          {/* Kepala Panah (Bentuk 'L' Emas) - Dipertebal ke 4.5 agar BOLD */}
          <path 
            d="M18.5 18.5V5.5H5.5" 
            stroke={colors.gold} 
            strokeWidth="4.5"   
            strokeLinecap="round" 
            strokeLinejoin="round"
          />
        </svg>

      </div>
    </div>
  );
};

export default NortisLogo;