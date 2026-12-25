import styled from "styled-components";

// Розкладки, які повторюються в різних файлах. Число в назві — відступ між елементами (px).
// Навмисно без пропсів: styled-компонент із пропсами рендериться приблизно вдвічі довше за статичний.
// &&& — сильніше за вкладені правила батьків на кшталт «& > div».

export const Row12 = styled.div`
  &&& {
    display: flex;
    align-items: center;
    gap: 12px;
  }
`;

export const InlineRow4 = styled.span`
  &&& {
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }
`;

export const BlackStage = styled.div`
  &&& {
    position: fixed;
    inset: 0;
    background: #000;
    z-index: 300000;
  }
`;

export const WrapRow10 = styled.div`
  &&& {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
  }
`;

export const DialogHeading = styled.h3`
  &&& {
    margin: 0;
    display: flex;
    align-items: center;
    gap: 8px;
  }
`;

export const Row6 = styled.div`
  &&& {
    display: flex;
    align-items: center;
    gap: 6px;
  }
`;
