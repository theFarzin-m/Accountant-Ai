export const money = (value: number) => `${new Intl.NumberFormat('fa-IR').format(value)} تومان`;
export const numberFa = (value: number) => new Intl.NumberFormat('fa-IR').format(value);
export const todayJalali = () => {
  const parts = new Intl.DateTimeFormat('en-US-u-ca-persian', { year:'numeric', month:'2-digit', day:'2-digit' }).formatToParts(new Date());
  const get = (type: string) => parts.find(p => p.type === type)?.value ?? '';
  return `${get('year')}/${get('month')}/${get('day')}`;
};
