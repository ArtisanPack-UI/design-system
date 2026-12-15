/** The reference satellite Price in React (#144). */
export interface PriceProps {
  amount: string;
  withTax?: boolean;
}

export function Price({ amount, withTax = false }: PriceProps) {
  return (
    <span className="ec-price" data-scope="price" data-part="root">
      <span data-scope="price" data-part="amount">
        {amount}
      </span>
      {withTax ? (
        <span data-scope="price" data-part="tax">
          incl. tax
        </span>
      ) : null}
    </span>
  );
}
