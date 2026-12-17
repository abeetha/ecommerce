import deskMat from '../../assets/desk-mat.svg';
import parcel from '../../assets/parcel.svg';

// Catalogue records have no image field. Decorative illustrations never replace the product name.
export function ProductArt({ name }: { name: string }) {
  return (
    <div className="product-art" aria-hidden="true">
      <img alt="" src={/\bdesk[ -]?mat\b/i.test(name) ? deskMat : parcel} />
    </div>
  );
}
