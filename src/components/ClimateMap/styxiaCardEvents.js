// Зв'язок панелі прогнозу на карті з картками погоди в App.
// FIND — detail { lat, lon, id }: App синхронно записує id наявної картки (або null)
// ADD  — detail { name, lat, lon, done(id | null) }
// OPEN — detail { id }: прогорнути до картки
export const CARD_FIND_EVENT = "stykhiia:card-find";
export const CARD_ADD_EVENT = "stykhiia:card-add";
export const CARD_OPEN_EVENT = "stykhiia:card-open";
