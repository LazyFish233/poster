export interface ShapeItem {
  name: string
  svg: string
  defaultFill?: string
}

export const basicShapes: ShapeItem[] = [
  { name: '矩形', svg: '<svg viewBox="0 0 100 100"><rect x="5" y="5" width="90" height="90" fill="#3B82F6"/></svg>', defaultFill: '#3B82F6' },
  { name: '圆形', svg: '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="45" fill="#EF4444"/></svg>', defaultFill: '#EF4444' },
  { name: '三角形', svg: '<svg viewBox="0 0 100 100"><polygon points="50,5 95,95 5,95" fill="#10B981"/></svg>', defaultFill: '#10B981' },
  { name: '五角星', svg: '<svg viewBox="0 0 100 100"><polygon points="50,5 61,35 95,35 68,57 79,90 50,70 21,90 32,57 5,35 39,35" fill="#F59E0B"/></svg>', defaultFill: '#F59E0B' },
  { name: '心形', svg: '<svg viewBox="0 0 100 100"><path d="M50,90 C20,65 5,45 5,30 C5,15 15,5 30,5 C40,5 47,10 50,18 C53,10 60,5 70,5 C85,5 95,15 95,30 C95,45 80,65 50,90Z" fill="#EC4899"/></svg>', defaultFill: '#EC4899' },
  { name: '菱形', svg: '<svg viewBox="0 0 100 100"><polygon points="50,5 95,50 50,95 5,50" fill="#8B5CF6"/></svg>', defaultFill: '#8B5CF6' },
  { name: '箭头右', svg: '<svg viewBox="0 0 100 100"><polygon points="10,25 65,25 65,10 90,50 65,90 65,75 10,75" fill="#6366F1"/></svg>', defaultFill: '#6366F1' },
  { name: '六边形', svg: '<svg viewBox="0 0 100 100"><polygon points="50,5 93,27.5 93,72.5 50,95 7,72.5 7,27.5" fill="#14B8A6"/></svg>', defaultFill: '#14B8A6' },
]

export const festivalShapes: ShapeItem[] = [
  { name: '灯笼', svg: '<svg viewBox="0 0 100 120"><ellipse cx="50" cy="60" rx="30" ry="40" fill="#EF4444"/><rect x="40" y="15" width="20" height="10" rx="2" fill="#FBBF24"/><line x1="50" y1="100" x2="50" y2="115" stroke="#EF4444" stroke-width="2"/><ellipse cx="50" cy="60" rx="30" ry="40" fill="none" stroke="#DC2626" stroke-width="2"/><line x1="50" y1="20" x2="50" y2="100" stroke="#DC2626" stroke-width="1" opacity="0.5"/><ellipse cx="50" cy="40" rx="28" ry="3" fill="none" stroke="#DC2626" stroke-width="1" opacity="0.5"/><ellipse cx="50" cy="80" rx="28" ry="3" fill="none" stroke="#DC2626" stroke-width="1" opacity="0.5"/></svg>', defaultFill: '#EF4444' },
  { name: '鞭炮', svg: '<svg viewBox="0 0 80 120"><rect x="25" y="10" width="30" height="20" rx="3" fill="#EF4444"/><rect x="28" y="35" width="24" height="16" rx="2" fill="#EF4444"/><rect x="31" y="56" width="18" height="14" rx="2" fill="#EF4444"/><rect x="34" y="75" width="12" height="12" rx="2" fill="#EF4444"/><line x1="40" y1="5" x2="40" y2="10" stroke="#FBBF24" stroke-width="2"/><line x1="40" y1="30" x2="40" y2="35" stroke="#FBBF24" stroke-width="1.5"/><line x1="40" y1="51" x2="40" y2="56" stroke="#FBBF24" stroke-width="1.5"/><circle cx="40" cy="3" r="3" fill="#FBBF24"/></svg>', defaultFill: '#EF4444' },
  { name: '福字', svg: '<svg viewBox="0 0 100 100"><rect x="5" y="5" width="90" height="90" rx="5" fill="#EF4444"/><text x="50" y="70" font-size="55" fill="#FBBF24" text-anchor="middle" font-weight="bold" font-family="serif">福</text></svg>', defaultFill: '#EF4444' },
  { name: '元宵', svg: '<svg viewBox="0 0 100 100"><circle cx="50" cy="55" r="35" fill="#FEF3C7"/><circle cx="50" cy="55" r="35" fill="none" stroke="#F59E0B" stroke-width="2"/><ellipse cx="50" cy="55" rx="15" ry="5" fill="none" stroke="#F59E0B" stroke-width="1" opacity="0.4"/><text x="50" y="65" font-size="20" fill="#92400E" text-anchor="middle" font-family="serif">元宵</text></svg>', defaultFill: '#FEF3C7' },
  { name: '粽子', svg: '<svg viewBox="0 0 100 100"><polygon points="50,10 85,80 15,80" fill="#16A34A"/><polygon points="50,10 85,80 15,80" fill="none" stroke="#15803D" stroke-width="2"/><line x1="35" y1="55" x2="65" y2="55" stroke="#BBF7D0" stroke-width="2"/><line x1="30" y1="65" x2="70" y2="65" stroke="#BBF7D0" stroke-width="2"/><text x="50" y="78" font-size="12" fill="white" text-anchor="middle">端午</text></svg>', defaultFill: '#16A34A' },
  { name: '月饼', svg: '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="#D97706"/><circle cx="50" cy="50" r="40" fill="none" stroke="#92400E" stroke-width="2"/><circle cx="50" cy="50" r="25" fill="#F59E0B"/><text x="50" y="56" font-size="16" fill="#92400E" text-anchor="middle" font-family="serif">中秋</text></svg>', defaultFill: '#D97706' },
]

export const otherShapes: ShapeItem[] = [
  { name: '对话框', svg: '<svg viewBox="0 0 120 100"><rect x="5" y="5" width="110" height="70" rx="15" fill="#E0E7FF"/><polygon points="25,75 40,95 55,75" fill="#E0E7FF"/><rect x="5" y="5" width="110" height="70" rx="15" fill="none" stroke="#6366F1" stroke-width="2"/></svg>', defaultFill: '#E0E7FF' },
  { name: '云朵', svg: '<svg viewBox="0 0 120 80"><ellipse cx="60" cy="45" rx="40" ry="25" fill="#DBEAFE"/><circle cx="35" cy="40" r="20" fill="#DBEAFE"/><circle cx="85" cy="40" r="18" fill="#DBEAFE"/><circle cx="50" cy="28" r="18" fill="#DBEAFE"/><circle cx="72" cy="26" r="16" fill="#DBEAFE"/></svg>', defaultFill: '#DBEAFE' },
  { name: '闪电', svg: '<svg viewBox="0 0 80 120"><polygon points="45,5 15,55 35,55 25,115 65,50 42,50 55,5" fill="#FBBF24"/></svg>', defaultFill: '#FBBF24' },
  { name: '标签', svg: '<svg viewBox="0 0 120 60"><path d="M10,5 H100 L115,30 L100,55 H10 C5,55 5,5 10,5Z" fill="#F472B6"/></svg>', defaultFill: '#F472B6' },
  { name: '徽章', svg: '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" fill="#6366F1"/><circle cx="50" cy="50" r="35" fill="none" stroke="white" stroke-width="2" stroke-dasharray="4,3"/></svg>', defaultFill: '#6366F1' },
  { name: '旗帜', svg: '<svg viewBox="0 0 100 120"><line x1="15" y1="10" x2="15" y2="115" stroke="#64748B" stroke-width="3"/><path d="M15,15 Q55,5 90,25 Q55,45 15,55Z" fill="#EF4444"/></svg>', defaultFill: '#EF4444' },
]
