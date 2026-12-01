import React from 'react';

interface BrandEmblemProps {
  className?: string;
}

/**
 * โลโก้ "ใจใส คัดกรอง" รูปโล่ปกป้องพร้อมหัวใจยิ้มแย้ม
 */
export const BrandEmblem: React.FC<BrandEmblemProps> = ({
  className = 'w-9 h-9',
}) => {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Outer soft badge */}
      <circle cx="32" cy="32" r="30" fill="#FFFDF9" stroke="#EAD9C0" strokeWidth="2" />
      {/* Shield outline */}
      <path
        d="M32 10L50 17.5V31.2C50 42.4 42.3 51.8 32 54.5C21.7 51.8 14 42.4 14 31.2V17.5L32 10Z"
        fill="#EBF6F9"
        stroke="#1E6F88"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {/* Warm heart inside */}
      <path
        d="M32 43.2C32 43.2 21 36.2 21 28.4C21 24.7 23.9 22 27.2 22C29.4 22 31.1 23.2 32 24.8C32.9 23.2 34.6 22 36.8 22C40.1 22 43 24.7 43 28.4C43 36.2 32 43.2 32 43.2Z"
        fill="#F48B7B"
        stroke="#1E6F88"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {/* Gentle smile on heart */}
      <path
        d="M28.2 30.8C29.2 32.4 30.6 33.1 32 33.1C33.4 33.1 34.8 32.4 35.8 30.8"
        stroke="#FFFDF9"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      {/* Accent sparkle */}
      <path
        d="M47 13L48.1 15.6L50.7 16.7L48.1 17.8L47 20.4L45.9 17.8L43.3 16.7L45.9 15.6L47 13Z"
        fill="#EAB308"
      />
    </svg>
  );
};

/**
 * ภาพประกอบเวกเตอร์: บุคลากรสุขภาพให้คำปรึกษาวัยรุ่นอย่างอบอุ่น
 */
export const CounselingIllustration: React.FC<{ className?: string }> = ({
  className = 'w-64 h-36',
}) => {
  return (
    <svg
      viewBox="0 0 360 190"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Sunlit window backdrop */}
      <rect x="20" y="16" width="110" height="108" rx="10" fill="#E6F2F6" stroke="#D3E5EC" strokeWidth="2" />
      <line x1="75" y1="16" x2="75" y2="124" stroke="#FFFDF9" strokeWidth="3" />
      <line x1="20" y1="70" x2="130" y2="70" stroke="#FFFDF9" strokeWidth="3" />

      {/* Warm bookshelf silhouette */}
      <rect x="266" y="24" width="76" height="106" rx="8" fill="#EED9BF" />
      <rect x="274" y="34" width="60" height="22" rx="4" fill="#F9EFE1" />
      <rect x="278" y="39" width="8" height="17" rx="1.5" fill="#1E6F88" />
      <rect x="288" y="42" width="7" height="14" rx="1.5" fill="#F48B7B" />
      <rect x="298" y="38" width="9" height="18" rx="1.5" fill="#EAB308" />
      <rect x="274" y="64" width="60" height="22" rx="4" fill="#F9EFE1" />
      <rect x="280" y="69" width="12" height="17" rx="1.5" fill="#6BB1A5" />
      <rect x="295" y="72" width="10" height="14" rx="1.5" fill="#1E6F88" />

      {/* Decorative indoor plant */}
      <path d="M44 146C34 126 30 112 36 102C45 110 48 126 48 146H44Z" fill="#529B8E" />
      <path d="M48 146C56 125 65 112 72 106C70 119 60 134 52 146H48Z" fill="#3C8276" />
      <rect x="38" y="144" width="22" height="18" rx="4" fill="#D59B6A" />

      {/* Counselor / Doctor */}
      <path d="M126 66C126 43 142 30 162 30C182 30 198 44 198 68V104H126V66Z" fill="#6D4534" />
      <circle cx="162" cy="66" r="24" fill="#FBD3BA" />
      {/* Doctor hair bangs */}
      <path d="M138 62C142 46 158 40 174 44C183 47 187 55 186 64C178 55 166 52 152 55C146 57 142 60 138 62Z" fill="#6D4534" />
      {/* Friendly eyes & smile */}
      <path d="M150 66C152 63.5 155 63.5 157 66" stroke="#4A2D20" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M167 66C169 63.5 172 63.5 174 66" stroke="#4A2D20" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="147" cy="72" r="3" fill="#F48B7B" opacity="0.45" />
      <circle cx="177" cy="72" r="3" fill="#F48B7B" opacity="0.45" />
      <path d="M156 76C159.5 79.5 164.5 79.5 168 76" stroke="#9B4D3D" strokeWidth="2.2" strokeLinecap="round" />

      {/* Doctor white coat & teal scrubs */}
      <path d="M116 158C116 122 135 100 162 100C189 100 208 122 208 158H116Z" fill="#FFFFFF" stroke="#D5E3E8" strokeWidth="2" />
      <path d="M148 102L162 146L176 102H148Z" fill="#2A7B92" />
      {/* Stethoscope */}
      <path d="M144 102C141 118 146 132 162 132C178 132 183 118 180 102" stroke="#1E6F88" strokeWidth="3.2" strokeLinecap="round" fill="none" />
      <circle cx="179" cy="126" r="5" fill="#E2E8F0" stroke="#1E6F88" strokeWidth="2" />

      {/* Tablet held by counselor */}
      <rect x="148" y="130" width="46" height="30" rx="5" fill="#1E293B" />
      <rect x="152" y="134" width="38" height="22" rx="2.5" fill="#EFF6FF" />
      <rect x="157" y="144" width="6" height="8" rx="1" fill="#1E6F88" />
      <rect x="166" y="140" width="6" height="12" rx="1" fill="#38BDF8" />
      <rect x="175" y="137" width="6" height="15" rx="1" fill="#10B981" />

      {/* Adolescent Student */}
      <path d="M222 72C222 50 237 38 256 38C275 38 288 52 288 74L295 110H274L222 104V72Z" fill="#283142" />
      <circle cx="254" cy="74" r="22" fill="#FBD3BA" />
      <path d="M232 68C236 52 252 47 268 52C274 54 277 60 276 68C268 60 258 57 245 60C239 62 235 65 232 68Z" fill="#283142" />
      {/* Ponytail */}
      <path d="M276 64C292 68 298 86 293 104C286 100 282 88 276 76V64Z" fill="#283142" />
      {/* Student eyes & smile */}
      <circle cx="244" cy="74" r="2.3" fill="#1E293B" />
      <circle cx="262" cy="74" r="2.3" fill="#1E293B" />
      <circle cx="239" cy="80" r="2.8" fill="#F48B7B" opacity="0.45" />
      <circle cx="267" cy="80" r="2.8" fill="#F48B7B" opacity="0.45" />
      <path d="M248 84C251.5 87 256.5 87 260 84" stroke="#9B4D3D" strokeWidth="2.2" strokeLinecap="round" />

      {/* Student uniform & navy bow */}
      <path d="M214 158C214 125 232 106 254 106C276 106 294 125 294 158H214Z" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
      <path d="M242 106L254 122L266 106" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1.5" />
      <path d="M246 118L254 122L262 118L259 128L254 124L249 128L246 118Z" fill="#1E3A5F" />

      {/* Warm wooden desk */}
      <rect x="82" y="156" width="240" height="12" rx="4" fill="#C98A55" />
      <rect x="92" y="168" width="220" height="10" rx="2" fill="#B07340" />

      {/* Sparkles matching banner */}
      <path d="M110 38L112 43L117 45L112 47L110 52L108 47L103 45L108 43L110 38Z" fill="#EAB308" />
      <path d="M212 30L213.5 34L217.5 35.5L213.5 37L212 41L210.5 37L206.5 35.5L210.5 34L212 30Z" fill="#EAB308" />
    </svg>
  );
};
