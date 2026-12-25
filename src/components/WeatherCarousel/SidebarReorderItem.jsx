import { useState } from "react";
import { Reorder, useDragControls } from "framer-motion";
import { CitySidebarItem } from "./citySidebarStyles.js";

/* Рядок панелі, який тягнуть за ручку ⠿: піднімається над іншими й іде за пальцем,
   сусіди плавно розсуваються, порожнього місця не лишається (Reorder з framer-motion) */
/* Без збільшення: список обрізає все, що ширше за нього. «Піднята» плитка — це тінь знизу
   (від'ємний розмах, щоб не вилазила з боків) і бірюзова рамка самої плитки */
const CITY_TILE_LIFT = {
  zIndex: 5,
  boxShadow: "0 14px 18px -8px rgba(0, 0, 0, 0.85)",
};
export const SidebarReorderItem = ({ children, onDragEnd, ...props }) => {
  const controls = useDragControls();
  const [isLifted, setIsLifted] = useState(false);
  return (
    <CitySidebarItem
      as={Reorder.Item}
      dragListener={false}
      dragControls={controls}
      whileDrag={CITY_TILE_LIFT}
      onDragStart={() => setIsLifted(true)}
      onDragEnd={(...args) => {
        setIsLifted(false);
        onDragEnd?.(...args);
      }}
      {...props}
    >
      {children(controls, isLifted)}
    </CitySidebarItem>
  );
};
