import { html, nothing } from "lit";
import type { StoryLabels } from "../../locales";
import { icon } from "../icons";
import { destinationUrl, httpUrl } from "../../utils/safe-url";
import type { StoryAd } from "../../types";
import type { StoryProductDetails } from "../../utils/hydrate-products";
import { onForegroundOpen } from "./cta";
import { readProductPrice, type ProductPrice } from "./price";

/** What the card shows of the Story's product, with the prices formatted. */
export interface CardProduct {
  name: string;
  imageUrl?: string;
  price?: string;
  /** The "from" price, struck through. Only with a price. */
  listPrice?: string;
  /** The product page, opened by view product link button. */
  url?: string;
  /** The SKU added to the cart. Without one, there is no add to cart. */
  sku?: string;
  /** The product's seller, sent with the SKU when known. */
  seller?: string;
  /** Accessible name of the product button: name and prices. */
  label: string;
  /**
   * The product's details are being fetched: placeholders show in place of
   * the image, the name, the price and add to cart.
   */
  isLoading?: boolean;
  /**
   * Set when the fetched product can't be bought: add to cart becomes a
   * disabled button, and without a price this text ("Esgotado") shows in its
   * place.
   */
  soldOut?: string;
}

/**
 * The Story's product as fetched: `"loading"` while the request runs, its
 * details once found, or undefined without them (no request, not found,
 * failed). Without a fetched price, name or image, the ad server's shows.
 */
export type FetchedProduct = StoryProductDetails | "loading" | undefined;

/**
 * The card's view of a Story's product, or undefined when the Story has none
 * (its destination is a link) or, once loaded, the product has no name,
 * fetched or from the ad server.
 *
 * The name and the image are the fetched ones when there are, and otherwise
 * the ad server's. While the product loads, placeholders show in place of
 * both, even without a name from the ad server, which may come with the
 * product; the accessible name is the ad server's name, or
 * `labels.productLoading` without one.
 *
 * The price is the fetched one when there is one; while the product loads,
 * none; and otherwise the ad server's, from `product_metadata`. A fetched
 * product that can't be bought still shows its price, or `labels.soldOut`
 * when it has none. Its price of 0 is no price: Intelligent Search gives one
 * to a SKU out of stock.
 */
export function toCardProduct(
  story: Pick<StoryAd, "product" | "destination_url">,
  format: (amount: number) => string,
  labels: StoryLabels,
  fetched?: FetchedProduct,
): CardProduct | undefined {
  const product = story.product;
  if (!product) return undefined;
  const details = fetched === "loading" ? undefined : fetched;
  const name = details?.name?.trim() || product.product_name?.trim() || "";
  if (!name && fetched !== "loading") return undefined;

  const base = {
    name,
    imageUrl:
      httpUrl(details?.imageUrl) ?? httpUrl(product.image_url) ?? undefined,
    url: destinationUrl(story.destination_url) ?? undefined,
    sku: product.product_sku?.trim() || undefined,
    seller: product.seller_id?.trim() || undefined,
  };

  if (fetched === "loading") {
    const label = name ? labels.product(name) : labels.productLoading;
    return { ...base, label, isLoading: true };
  }
  const soldOut = fetched?.available === false ? labels.soldOut : undefined;
  const shown = (amounts: ProductPrice | undefined) =>
    soldOut && amounts?.price === 0 ? undefined : amounts;
  const amounts =
    shown(fetched?.price) ?? shown(readProductPrice(product.product_metadata));
  const price = amounts && format(amounts.price);
  const listPrice =
    amounts?.listPrice === undefined ? undefined : format(amounts.listPrice);

  return {
    ...base,
    price,
    listPrice,
    soldOut,
    label: labels.product(name, price, listPrice, soldOut),
  };
}

const priceSkeleton = html`
  <span
    class="product-price product-loading product-price-loading"
    aria-hidden="true"
  ></span>
`;

// The add to cart and view product buttons' places, while the product
// loads. Hidden from assistive technology, as the price's.
const addToCartSkeleton = html`
  <span
    class="product-loading product-add-to-cart-loading"
    aria-hidden="true"
  ></span>
`;
const viewProductSkeleton = html`
  <span class="product-loading product-view-loading" aria-hidden="true"></span>
`;

// The price and, on sale, the "from" price struck through beside it. Sold out
// without a price, the sold out text; otherwise without a price, nothing.
function renderPrice({ soldOut, price, listPrice }: CardProduct) {
  if (!price) {
    return soldOut
      ? html`<span class="product-price product-sold-out">${soldOut}</span>`
      : nothing;
  }

  return html`
    <span class="product-price">
      <span>${price}</span>
      ${listPrice
        ? html`<s class="product-list-price">${listPrice}</s>`
        : nothing}
    </span>
  `;
}

// The image's and the name's, while the product loads: hidden from assistive
// technology, which reads the pill's label.
const summarySkeleton = html`
  <span
    class="product-image product-loading product-image-loading"
    aria-hidden="true"
  ></span>
  <span class="product-info">
    <span
      class="product-loading product-name-loading"
      aria-hidden="true"
    ></span>
    ${priceSkeleton}
  </span>
`;

// Image, name and prices: what the pill shows. While the product loads,
// placeholders, so the ad server's name and image don't show and then
// change.
function renderSummary(product: CardProduct) {
  if (product.isLoading) return summarySkeleton;
  return html`
    ${product.imageUrl
      ? html`<img class="product-image" alt="" src=${product.imageUrl} />`
      : nothing}
    <span class="product-info">
      <span class="product-name">${product.name}</span>
      ${renderPrice(product)}
    </span>
  `;
}

/**
 * The product pill on the carousel card: image, name (up to two lines),
 * price and, on sale, the "from" price struck through. Without a price, only
 * the name. A button of its own, beside the card's (a button can't contain
 * another).
 */
export function renderProduct(product: CardProduct, onSelect: () => void) {
  return html`
    <button
      type="button"
      class="card-product"
      aria-label=${product.label}
      @click=${onSelect}
    >
      ${renderSummary(product)}
    </button>
  `;
}

/** What the panel does with the cart. Without `onAddToCart`, no add to cart. */
export interface ProductCartActions {
  /**
   * How many of the product were added from the element. Above 0, a stepper
   * shows in place of add to cart.
   */
  cartQuantity?: number;
  /** Called by add to cart and the stepper's plus. */
  onAddToCart?: () => void;
  /** Called by the stepper's minus, a trash with one left. */
  onRemoveFromCart?: () => void;
}

export interface ExpandableProductOptions extends ProductCartActions {
  /** Whether the panel with the actions shows. */
  open: boolean;
  /** Called by the pill's button, to open or close the panel. */
  onToggle: () => void;
  /** Id of the panel, for the button's aria-controls. */
  panelId: string;
  /** The texts: add to cart, its disabled "unavailable" and view product. */
  labels: StoryLabels;
  /**
   * Called by view product, as it opens the product page in a new tab. Not
   * called when the tab opens in the background (see opensInBackground).
   */
  onViewProduct?: () => void;
}

const STEPPER_ADD_CLASS = "product-stepper-add";
const ADD_TO_CART_CLASS = "product-add-to-cart";

/**
 * Moves the focus to the control that takes the place of the one clicked
 * when add to cart and the stepper swap: the stepper's plus (`"stepper"`) or
 * add to cart (`"add"`). Does nothing if the panel isn't in `root`.
 */
export function focusCartAction(root: ParentNode, action: "add" | "stepper") {
  const className =
    action === "stepper" ? STEPPER_ADD_CLASS : ADD_TO_CART_CLASS;
  root.querySelector<HTMLElement>(`.${className}`)?.focus();
}

// In the cart: minus (a trash with one left), the quantity and plus, in the
// add to cart button's place.
function renderStepper(
  quantity: number,
  {
    labels,
    onAddToCart,
    onRemoveFromCart,
  }: Pick<
    ExpandableProductOptions,
    "labels" | "onAddToCart" | "onRemoveFromCart"
  >,
) {
  const last = quantity === 1;

  return html`
    <div
      class="product-action product-stepper"
      role="group"
      aria-label=${labels.cartQuantity}
    >
      <button
        type="button"
        class="product-stepper-button product-stepper-remove"
        aria-label=${last ? labels.removeFromCart : labels.decreaseQuantity}
        @click=${onRemoveFromCart}
      >
        ${icon(last ? "trash" : "minus")}
      </button>
      <span class="product-quantity">${quantity}</span>
      <button
        type="button"
        class="product-stepper-button ${STEPPER_ADD_CLASS}"
        aria-label=${labels.increaseQuantity}
        @click=${onAddToCart}
      >
        ${icon("plus")}
      </button>
    </div>
  `;
}

// Add to cart: its placeholder while the product loads, a disabled button
// when sold out, and the stepper once in the cart. Nothing without a SKU or
// an `onAddToCart` to call.
function renderAddToCart(
  { isLoading, soldOut, sku }: CardProduct,
  options: ExpandableProductOptions,
) {
  const { labels, onAddToCart, cartQuantity = 0 } = options;
  if (!sku || !onAddToCart) return nothing;
  if (isLoading) return addToCartSkeleton;
  if (soldOut) {
    return html`
      <button type="button" class="product-action product-unavailable" disabled>
        ${labels.unavailable}
      </button>
    `;
  }
  if (cartQuantity > 0) return renderStepper(cartQuantity, options);
  return html`
    <button
      type="button"
      class="product-action ${ADD_TO_CART_CLASS}"
      @click=${onAddToCart}
    >
      ${labels.addToCart}
    </button>
  `;
}

// View product: the product page, in a new tab. Its placeholder while the
// product loads, so it doesn't show before the rest of the panel. Nothing
// without a URL.
function renderViewProduct(
  { isLoading, url }: CardProduct,
  { labels, onViewProduct }: ExpandableProductOptions,
) {
  if (!url) return nothing;
  if (isLoading) return viewProductSkeleton;
  return html`
    <a
      class="product-action product-view"
      href=${url}
      target="_blank"
      rel="noopener noreferrer"
      @click=${onForegroundOpen(onViewProduct)}
    >
      ${labels.viewProduct}
    </a>
  `;
}

// Announces the quantity in the cart. It stays in the panel while the stepper
// comes and goes, so the first value is announced too.
function renderCartStatus(
  { sku }: CardProduct,
  { labels, cartQuantity = 0, onAddToCart }: ExpandableProductOptions,
) {
  if (!sku || !onAddToCart) return nothing;

  return html`
    <span class="product-cart-status" role="status">
      ${cartQuantity > 0 ? `${labels.cartQuantity}: ${cartQuantity}` : ""}
    </span>
  `;
}

/**
 * The product pill in the player. The pill is a button that opens a panel
 * below it, as in the prototype, with "Adicionar ao carrinho" (a disabled
 * "Produto indisponível" when sold out) and "Ver produto" (the product page,
 * in a new tab; only with a URL). While the product loads, both show
 * placeholders. Open, the pill turns white.
 *
 * Add to cart calls `onAddToCart` and leaves the panel open. With
 * `cartQuantity` above 0, a stepper takes its place: minus (a trash with one
 * left) calls `onRemoveFromCart`, plus `onAddToCart`.
 */
export function renderExpandableProduct(
  product: CardProduct,
  options: ExpandableProductOptions,
) {
  const { open } = options;

  return html`
    <div class="card-product product-expandable" ?data-open=${open}>
      <button
        type="button"
        class="product-summary"
        aria-label=${product.label}
        aria-expanded=${open ? "true" : "false"}
        aria-controls=${options.panelId}
        @click=${options.onToggle}
      >
        ${renderSummary(product)}
        <span class="product-toggle">${icon("caretUp")}</span>
      </button>
      <div id=${options.panelId} class="product-panel" ?inert=${!open}>
        <div class="product-actions">
          ${renderCartStatus(product, options)}
          ${renderAddToCart(product, options)}
          ${renderViewProduct(product, options)}
        </div>
      </div>
    </div>
  `;
}
