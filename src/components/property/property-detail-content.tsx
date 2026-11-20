"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { ArrowRight, Check, ExternalLink, Phone, Star } from "lucide-react";
import { TGCSAStars } from "@/components/atoms/tgcsa-stars";
import { useTranslations, useLocale } from "next-intl";
import { Button } from "@/components/ui/button";
import { ScrollReveal } from "@/components/animations/scroll-reveal";
import { BrandDivider } from "@/components/global/brand-divider";
import { PropertyAwards } from "@/components/property/property-awards";
import { Link } from "@/i18n/navigation";
import { ChevronDown } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { getReviewsForProperty, restaurants } from "@/data/content";
import type { Property } from "@/types";
import type { FaqEntry } from "@/lib/property-faq";
import { cn } from "@/lib/utils";
import type { Locale } from "@/i18n/routing";
import { pickLocale, pickOptional, formatIndicative, formatZar } from "@/lib/i18n-content";
import { recordBookingHandoff } from "@/lib/booking-handoff";
import { WhatsAppIcon } from "@/components/atoms/whatsapp-icon";
import { track } from "@/lib/analytics";
import { PHONE_E164, PHONE_DISPLAY, whatsappLink } from "@/lib/contact";

const GUEST_APP_URL = "https://app.urbanelephant.co.za/guest";

interface PropertyDetailContentProps {
  property: Property;
  faqs?: FaqEntry[];
}

function PropertyFaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-stone-200">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-start justify-between gap-6 py-5 text-left"
        aria-expanded={open}
      >
        <span className="text-base md:text-lg text-[#24272a] font-medium leading-snug pr-4">
          {q}
        </span>
        <ChevronDown
          className={cn(
            "w-5 h-5 text-stone-500 mt-1 shrink-0 transition-transform duration-300",
            open && "rotate-180",
          )}
        />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.25, 0.1, 0.25, 1] }}
            className="overflow-hidden"
          >
            <p className="pb-5 pr-10 text-stone-600 leading-relaxed">{a}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function PropertyDetailContent({ property, faqs = [] }: PropertyDetailContentProps) {
  const t = useTranslations("properties");
  const tCurrency = useTranslations("currency");
  const tHotline = useTranslations("hotline");
  const locale = useLocale() as Locale;

  // Publish which property is on screen so the global hotline (mounted above
  // this page in the tree) can name it in its WhatsApp pre-fill.
  useEffect(() => {
    document.body.dataset.propertyName = property.name;
    return () => {
      delete document.body.dataset.propertyName;
    };
  }, [property.name]);

  const [showBookingBar, setShowBookingBar] = useState(false);
  useEffect(() => {
    const handler = () => {
      const show = window.scrollY > window.innerHeight * 0.6;
      setShowBookingBar(show);
      // Signals the reservation hotline to lift above the sticky bar (globals.css)
      document.body.dataset.bookingBar = show ? "1" : "0";
    };
    handler();
    window.addEventListener("scroll", handler, { passive: true });
    return () => {
      window.removeEventListener("scroll", handler);
      delete document.body.dataset.bookingBar;
    };
  }, []);

  const description = pickOptional(property.description, locale) ?? [];
  const lead = description[0];
  const body = description.slice(1);
  const galleryImages = property.gallery ?? [];

  // Image+text interleave: pair body paragraphs with gallery images, leaving
  // the rest of the gallery for the closing grid.
  const interleavedPairs = body.slice(0, 2).map((paragraph, i) => ({
    paragraph,
    image: galleryImages[i] ?? property.heroImage,
    flip: i % 2 === 1,
  }));
  const tailParagraphs = body.slice(2);
  const tailGallery = galleryImages.slice(2);

  const stars = property.gradingPending ? 0 : (property.starRating ?? 0);
  const hotelKind = stars ? `${stars}-star apartment hotel` : "apartment hotel";
  const propertyReviews = getReviewsForProperty(property.slug);

  // No booking link yet (a property before launch): every booking button turns
  // into a WhatsApp enquiry instead of pointing at the wrong inventory.
  const canBook = Boolean(property.bookingUrl);
  const enquiryHref = whatsappLink(t("enquireMessage", { property: property.name }));
  const onBookingClick = (source: string) => () =>
    canBook
      ? recordBookingHandoff({ property: property.name, source })
      : track("whatsapp_click", { source, property: property.name });
  const bookingHref = property.bookingUrl ?? enquiryHref;

  const neighbourhood = property.neighbourhood;
  const neighbourhoodBody = neighbourhood ? pickLocale(neighbourhood.body, locale) : [];
  const neighbourhoodRestaurants = (neighbourhood?.restaurants ?? [])
    .map((slug) => restaurants.find((r) => r.slug === slug))
    .filter((r): r is NonNullable<typeof r> => Boolean(r));
  const guestAppItems = t.raw("guestAppItems") as string[];
  const ownerItems = property.ownerInvite ? (t.raw("ownerItems") as string[]) : [];

  return (
    <article className="bg-white">
      {/* Hero: full-bleed image with type sitting OVER the photograph */}
      <header className="relative h-[88vh] min-h-[640px] w-full overflow-hidden bg-[#24272a]">
        {property.heroImage && (
          <Image
            src={property.heroImage}
            alt={`Urban Elephant at ${property.name}, ${hotelKind} in ${pickOptional(property.location, locale) ?? "Cape Town"}`}
            fill
            priority
            sizes="100vw"
            className="object-cover"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/30" />

        <div className="absolute inset-x-0 bottom-0">
          <div className="container mx-auto px-6 lg:px-12 pb-16 lg:pb-20">
            <ScrollReveal>
              <div className="flex items-center gap-4 mb-6">
                {stars > 0 && (
                  <div className="flex items-center gap-2">
                    <TGCSAStars count={stars} size={16} />
                    <span className="text-white/60 text-[10px] uppercase tracking-[0.2em] font-medium">
                      TGCSA
                    </span>
                  </div>
                )}
                <span className="text-white/70 text-xs uppercase tracking-[0.3em]">
                  {pickOptional(property.location, locale)}
                </span>
              </div>
              {property.launch && (
                <p className="inline-flex items-center rounded-full bg-white/15 px-4 py-1.5 mb-6 text-white text-[11px] uppercase tracking-[0.2em] font-medium backdrop-blur-sm">
                  {t("launchBadge")}
                </p>
              )}
              <h1 className="text-white text-balance leading-[0.92]">
                <span className="block text-[clamp(3.5rem,11vw,11rem)] font-light tracking-[-0.04em]">
                  {property.name}
                </span>
              </h1>
              {property.headline && (
                <p className="text-white text-2xl md:text-3xl font-light tracking-tight mt-6 text-balance">
                  {pickLocale(property.headline, locale)}
                </p>
              )}
              {property.tagline && (
                <p className="text-white/80 text-base md:text-lg max-w-xl mt-6 text-balance font-light leading-relaxed">
                  {pickOptional(property.tagline, locale)}
                </p>
              )}
              {property.bookingCtas && (
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <Button variant="primary" size="lg" asChild>
                    <a
                      href={bookingHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={onBookingClick("property_hero")}
                    >
                      {canBook ? (
                        t("bookDirect")
                      ) : (
                        <>
                          <WhatsAppIcon className="w-4 h-4 mr-2" />
                          {t("enquire")}
                        </>
                      )}
                    </a>
                  </Button>
                  <a
                    href="#amenities"
                    className="inline-flex h-12 items-center rounded-full border border-white/60 px-6 text-sm font-bold text-white transition-colors hover:bg-white/10"
                  >
                    {t("exploreApartments")}
                  </a>
                  {!canBook && (
                    <span className="w-full text-white/70 text-xs uppercase tracking-[0.25em] mt-1">
                      {t("bookingsOpeningSoon")}
                    </span>
                  )}
                </div>
              )}
            </ScrollReveal>
          </div>
        </div>
      </header>

      {/* Lead paragraph with drop cap */}
      {lead && (
        <section className="py-24 lg:py-32">
          <div className="container mx-auto px-6 lg:px-12">
            <div className="grid lg:grid-cols-12 gap-x-12 gap-y-8">
              <ScrollReveal className="lg:col-span-3">
                <p className="text-[var(--color-brand-anchor)] uppercase tracking-[0.3em] text-xs">
                  {t("aboutEyebrow")}
                </p>
                <p className="text-stone-400 text-xs uppercase tracking-[0.2em] mt-3">
                  {t("propertyNo", { number: String(property.order ?? 0).padStart(2, "0") })}
                </p>
              </ScrollReveal>
              <ScrollReveal className="lg:col-span-9">
                <p className="drop-cap text-stone-700 text-xl md:text-2xl leading-[1.55] font-light">
                  {lead}
                </p>
              </ScrollReveal>
            </div>
          </div>
        </section>
      )}

      {/* Owner invite: at launch, filling the building matters more than anything */}
      {property.ownerInvite && (
        <section className="py-20 lg:py-28 bg-[#24272a] text-white">
          <div className="container mx-auto px-6 lg:px-12">
            <div className="grid lg:grid-cols-12 gap-x-12 gap-y-10">
              <ScrollReveal className="lg:col-span-6">
                <p className="text-[var(--color-brand-mid)] uppercase tracking-[0.3em] text-xs mb-4">
                  {t("ownerEyebrow", { name: property.name })}
                </p>
                <h2 className="text-3xl md:text-5xl font-light tracking-tight text-balance leading-[1.05]">
                  {t("ownerHeading", { name: property.name })}
                </h2>
                <p className="text-white/75 text-base lg:text-lg leading-relaxed mt-6 max-w-xl">
                  {t("ownerLead", { name: property.name })}
                </p>
                {/* Niles, 20 Nov: the one thing that must stand out */}
                <div className="mt-10 border-l-4 border-[var(--color-brand-anchor)] pl-6">
                  <p className="text-2xl md:text-3xl lg:text-4xl font-light tracking-tight text-balance leading-tight">
                    {t("ownerIncomeHeading")}
                  </p>
                  <p className="text-white/75 text-base lg:text-lg leading-relaxed mt-4 max-w-xl">
                    {t("ownerIncomeBody")}
                  </p>
                </div>
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <Button variant="primary" size="lg" asChild>
                    <Link href="/property-application#apply">
                      {t("ownerCta")}
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Link>
                  </Button>
                  <a
                    href={whatsappLink(t("ownerWhatsappMessage", { property: property.name }))}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => track("whatsapp_click", { source: "property_owner_invite", property: property.name })}
                    className="inline-flex h-12 items-center rounded-full border border-white/60 px-6 text-sm font-bold text-white transition-colors hover:bg-white/10"
                  >
                    <WhatsAppIcon className="w-4 h-4 mr-2" />
                    {t("ownerWhatsapp")}
                  </a>
                </div>
              </ScrollReveal>
              <ScrollReveal className="lg:col-start-8 lg:col-span-5 lg:self-end">
                <p className="text-white/60 text-sm mb-4">{t("ownerListIntro")}</p>
                <ul className="space-y-3">
                  {ownerItems.map((item) => (
                    <li key={item} className="flex items-start gap-3 font-light">
                      <Check className="w-4 h-4 mt-1 shrink-0 text-[var(--color-brand-mid)]" aria-hidden />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </ScrollReveal>
            </div>
          </div>
        </section>
      )}

      <BrandDivider withMark />

      {/* Image + text interleaving */}
      {interleavedPairs.length > 0 && (
        <section
          className={cn(
            "py-24 lg:py-32",
            // Before photos arrive the pairs are text only; keep them together.
            interleavedPairs.some((p) => p.image) ? "space-y-24 lg:space-y-32" : "space-y-6",
          )}
        >
          {interleavedPairs.map((pair, i) => (
            <div key={i} className="container mx-auto px-6 lg:px-12">
              {!pair.image ? (
                <ScrollReveal className="max-w-3xl mx-auto">
                  <p className="text-stone-600 text-base lg:text-lg leading-relaxed">
                    {pair.paragraph}
                  </p>
                </ScrollReveal>
              ) : (
              <div
                className={`grid lg:grid-cols-12 gap-12 lg:gap-16 items-center ${
                  pair.flip ? "lg:[&>*:first-child]:order-2" : ""
                }`}
              >
                <ScrollReveal
                  direction={pair.flip ? "right" : "left"}
                  className="lg:col-span-7"
                >
                  {pair.image && (
                    <div className="relative aspect-[4/3] overflow-hidden bg-stone-100">
                      <Image
                        src={pair.image}
                        alt={`Urban Elephant at ${property.name} apartment interior, ${pickOptional(property.location, locale) ?? "Cape Town"}, view ${i + 1}`}
                        fill
                        sizes="(max-width: 1024px) 100vw, 60vw"
                        className="object-cover"
                      />
                    </div>
                  )}
                </ScrollReveal>
                <ScrollReveal
                  direction={pair.flip ? "left" : "right"}
                  className="lg:col-span-5"
                >
                  <p className="text-stone-600 text-base lg:text-lg leading-relaxed">
                    {pair.paragraph}
                  </p>
                </ScrollReveal>
              </div>
              )}
            </div>
          ))}
        </section>
      )}

      {/* Pull-quote moment + remaining narrative */}
      {tailParagraphs.length > 0 && (
        <>
          <section className="py-20 lg:py-28 bg-stone-50 relative overflow-hidden">
            <div
              className="absolute -top-1/2 -left-1/4 w-[60%] h-[180%] opacity-25 blur-3xl pointer-events-none"
              style={{ background: "var(--gradient-brand)" }}
            />
            <div className="container mx-auto px-6 lg:px-12 relative">
              <ScrollReveal className="max-w-4xl mx-auto text-center">
                <p className="pull-quote text-[#24272a]">
                  &ldquo;{tailParagraphs[0]}&rdquo;
                </p>
              </ScrollReveal>
            </div>
          </section>

          {tailParagraphs.slice(1).length > 0 && (
            <section className="py-24 lg:py-32">
              <div className="container mx-auto px-6 lg:px-12">
                <div className="max-w-3xl mx-auto space-y-6 text-stone-600 text-base lg:text-lg leading-relaxed">
                  {tailParagraphs.slice(1).map((paragraph, i) => (
                    <p key={i}>{paragraph}</p>
                  ))}
                </div>
              </div>
            </section>
          )}
        </>
      )}

      <BrandDivider withMark />

      {/* The Details: three column editorial block */}
      <section className="py-20 lg:py-28">
        <div className="container mx-auto px-6 lg:px-12">
          <ScrollReveal className="text-center mb-16">
            <p className="text-[var(--color-brand-anchor)] uppercase tracking-[0.3em] text-xs mb-4">
              {t("detailsEyebrow")}
            </p>
            <h2 className="text-3xl md:text-4xl lg:text-5xl text-[#24272a] tracking-tight">
              {t("detailsHeading")}
            </h2>
          </ScrollReveal>

          <div
            className={cn(
              "grid grid-cols-1 gap-x-10 gap-y-12 mx-auto",
              property.checkIn
                ? "md:grid-cols-2 lg:grid-cols-4 max-w-6xl"
                : "md:grid-cols-3 max-w-4xl",
            )}
          >
            <div>
              <p className="text-stone-400 text-[10px] uppercase tracking-[0.3em] mb-3">
                {t("addressLabel")}
              </p>
              <p className="text-[#24272a] text-lg font-light leading-snug">
                {property.address || pickOptional(property.location, locale)}
              </p>
            </div>
            <div>
              <p className="text-stone-400 text-[10px] uppercase tracking-[0.3em] mb-3">{t("gradingLabel")}</p>
              {stars > 0 ? (
                <>
                  <TGCSAStars count={stars} size={18} className="mb-2" />
                  <p className="text-[#24272a] text-lg font-light leading-snug">
                    {t("starApartmentHotel", { stars })}
                  </p>
                </>
              ) : (
                <p className="text-[#24272a] text-lg font-light leading-snug">
                  {t("gradingPending")}
                </p>
              )}
            </div>
            {property.checkIn && property.checkOut && (
              <div>
                <p className="text-stone-400 text-[10px] uppercase tracking-[0.3em] mb-3">
                  {t("checkInOutLabel")}
                </p>
                <p className="text-[#24272a] text-lg font-light leading-snug">
                  {t("checkInOut", { checkIn: property.checkIn, checkOut: property.checkOut })}
                </p>
              </div>
            )}
            <div>
              <p className="text-stone-400 text-[10px] uppercase tracking-[0.3em] mb-3">
                {property.priceRange ? t("ratesLabel") : t("ratesPlainLabel")}
              </p>
              {!property.priceRange && !canBook && (
                <p className="text-[#24272a] text-lg font-light leading-snug">
                  {t("ratesOnOpening")}
                </p>
              )}
              {property.priceRange && (
                <>
                  <p className="text-[#24272a] text-lg font-light leading-snug">
                    {property.priceRange.max
                      ? t("ratesRange", {
                          from: formatZar(property.priceRange.min),
                          to: formatZar(property.priceRange.max),
                        })
                      : t("ratesFrom", {
                          from: formatZar(property.priceRange.min),
                        })}
                  </p>
                  {(() => {
                    const indicative = formatIndicative(property.priceRange.min, locale);
                    if (!indicative) return null;
                    return (
                      <p className="text-stone-500 text-xs mt-1">
                        {tCurrency("indicativeNote", { amount: `${indicative}+` })}
                      </p>
                    );
                  })()}
                </>
              )}
              <a
                href={bookingHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={onBookingClick("property_page")}
                className="text-[var(--color-brand-anchor)] hover:opacity-70 transition-opacity text-sm mt-2 inline-block"
              >
                {canBook ? t("checkAvailability") : t("enquire")} →
              </a>
              <p className="text-[var(--color-brand-anchor)] text-xs mt-3 flex items-center gap-1.5">
                <Star
                  className="w-3.5 h-3.5 fill-[var(--color-brand-anchor)] flex-shrink-0"
                  aria-hidden
                />
                {t("pridePromiseNote")}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Amenities: typographic list */}
      {property.amenities && property.amenities.length > 0 && (
        <>
          <BrandDivider />
          <section id="amenities" className="py-20 lg:py-28 bg-stone-50 scroll-mt-24">
            <div className="container mx-auto px-6 lg:px-12">
              <ScrollReveal className="grid lg:grid-cols-12 gap-x-12 gap-y-8 mb-12">
                <div className="lg:col-span-3">
                  <p className="text-[var(--color-brand-anchor)] uppercase tracking-[0.3em] text-xs">
                    {t("amenities")}
                  </p>
                </div>
                <div className="lg:col-span-9">
                  <h2 className="text-3xl md:text-4xl text-[#24272a] tracking-tight max-w-xl">
                    {t("amenitiesHeading")}
                  </h2>
                </div>
              </ScrollReveal>

              <ScrollReveal className="grid lg:grid-cols-12 gap-x-12">
                <div className="lg:col-start-4 lg:col-span-9">
                  <ul className="editorial-list grid grid-cols-1 md:grid-cols-2 gap-x-12">
                    {property.amenities.map((amenity, i) => (
                      <li key={i}>
                        <span className="text-[#24272a] font-light text-lg">
                          {pickLocale(amenity.name, locale)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </ScrollReveal>
            </div>
          </section>
        </>
      )}

      {/* Neighbourhood: the streets around the building, with partner restaurants */}
      {neighbourhood && (
        <>
          <BrandDivider withMark />
          <section className="py-20 lg:py-28">
            <div className="container mx-auto px-6 lg:px-12">
              <ScrollReveal className="grid lg:grid-cols-12 gap-x-12 gap-y-8 mb-12">
                <div className="lg:col-span-3">
                  <p className="text-[var(--color-brand-anchor)] uppercase tracking-[0.3em] text-xs">
                    {t("neighbourhoodEyebrow")}
                  </p>
                </div>
                <div className="lg:col-span-9">
                  <h2 className="text-3xl md:text-4xl text-[#24272a] tracking-tight max-w-xl">
                    {pickLocale(neighbourhood.heading, locale)}
                  </h2>
                  <div className="mt-8 max-w-3xl space-y-5 text-stone-600 text-base lg:text-lg leading-relaxed">
                    {neighbourhoodBody.map((paragraph, i) => (
                      <p key={i}>{paragraph}</p>
                    ))}
                  </div>
                </div>
              </ScrollReveal>

              {neighbourhoodRestaurants.length > 0 && (
                <div className="grid lg:grid-cols-12 gap-x-12">
                  <div className="lg:col-start-4 lg:col-span-9 grid sm:grid-cols-2 gap-6">
                    {neighbourhoodRestaurants.map((r) => (
                      <ScrollReveal key={r.slug}>
                        <Link
                          href="/recommendations"
                          className="group block h-full border border-stone-200 bg-white hover:border-[var(--color-brand-anchor)] transition-colors"
                        >
                          {r.image && (
                            <div className="relative aspect-[4/3] overflow-hidden bg-stone-100">
                              <Image
                                src={r.image}
                                alt={`${r.name}, recommended by Urban Elephant`}
                                fill
                                sizes="(max-width: 640px) 100vw, 33vw"
                                className="object-cover group-hover:scale-[1.02] transition-transform duration-700 ease-out"
                              />
                            </div>
                          )}
                          <div className="p-6">
                            <p className="text-[#24272a] text-xl font-light">{r.name}</p>
                            {r.description && (
                              <p className="text-stone-600 text-sm leading-relaxed mt-2">
                                {pickLocale(r.description, locale)}
                              </p>
                            )}
                            {r.perk && (
                              <p className="text-[var(--color-brand-anchor)] text-sm mt-3">
                                {pickLocale(r.perk, locale)}
                              </p>
                            )}
                          </div>
                        </Link>
                      </ScrollReveal>
                    ))}
                  </div>
                </div>
              )}

              <ScrollReveal className="grid lg:grid-cols-12 gap-x-12 mt-12">
                <div className="lg:col-start-4 lg:col-span-9 flex flex-wrap items-baseline justify-between gap-4">
                  {neighbourhood.closing && (
                    <p className="pull-quote text-[#24272a] !text-2xl md:!text-3xl">
                      {pickLocale(neighbourhood.closing, locale)}
                    </p>
                  )}
                  <Link
                    href="/recommendations"
                    className="text-[var(--color-brand-anchor)] hover:opacity-70 transition-opacity text-sm inline-flex items-center gap-1.5"
                  >
                    {t("neighbourhoodMore")}
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </ScrollReveal>
            </div>
          </section>
        </>
      )}

      {/* Guest app */}
      {property.guestApp && (
        <>
          <BrandDivider />
          <section className="py-20 lg:py-28 bg-[var(--color-brand-wash)]/40 relative overflow-hidden">
            <div className="container mx-auto px-6 lg:px-12">
              <div className="grid lg:grid-cols-12 gap-x-12 gap-y-10">
                <ScrollReveal className="lg:col-span-5">
                  <p className="text-[var(--color-brand-anchor)] uppercase tracking-[0.3em] text-xs mb-4">
                    {t("guestAppEyebrow")}
                  </p>
                  <h2 className="text-3xl md:text-4xl lg:text-5xl text-[#24272a] tracking-tight">
                    {t("guestAppHeading")}
                  </h2>
                  <p className="text-stone-600 text-base lg:text-lg leading-relaxed mt-6">
                    {t("guestAppLead")}
                  </p>
                  <Button variant="primary" size="lg" asChild className="mt-8">
                    <a
                      href={GUEST_APP_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() =>
                        track("guest_app_click", { source: "property_page", property: property.name })
                      }
                    >
                      {t("guestAppCta")}
                      <ExternalLink className="w-4 h-4 ml-2" />
                    </a>
                  </Button>
                </ScrollReveal>
                <ScrollReveal className="lg:col-start-7 lg:col-span-6">
                  <p className="text-stone-500 text-sm mb-4">{t("guestAppListIntro")}</p>
                  <ul className="grid sm:grid-cols-2 gap-x-8 gap-y-3">
                    {guestAppItems.map((item) => (
                      <li key={item} className="flex items-start gap-3 text-[#24272a] font-light">
                        <Check className="w-4 h-4 mt-1 shrink-0 text-[var(--color-brand-anchor)]" aria-hidden />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </ScrollReveal>
              </div>
            </div>
          </section>
        </>
      )}

      {/* Guest reviews: what real guests said about this property */}
      {propertyReviews.length > 0 && (
        <>
          <BrandDivider />
          <section className="py-20 lg:py-28 bg-[#24272a] text-white">
            <div className="container mx-auto px-6 lg:px-12">
              <ScrollReveal className="text-center mb-16">
                <p className="text-[var(--color-brand-mid)] uppercase tracking-[0.3em] text-xs mb-4">
                  {t("reviewsEyebrow")}
                </p>
                <h2 className="text-3xl md:text-4xl lg:text-5xl font-light">
                  {t("reviewsHeading")}
                </h2>
              </ScrollReveal>

              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-6xl mx-auto">
                {propertyReviews.map((review) => (
                  <ScrollReveal key={review._id}>
                    <figure className="h-full flex flex-col border border-white/10 bg-white/[0.03] p-8">
                      <blockquote className="text-white/90 text-base leading-relaxed flex-1">
                        <p>&ldquo;{review.content}&rdquo;</p>
                      </blockquote>
                      <figcaption className="mt-6 pt-6 border-t border-white/10">
                        <p className="text-[var(--color-brand-mid)] font-medium">
                          {review.author}
                          {review.authorLocation && (
                            <span className="text-white/50 font-light">
                              {", "}{review.authorLocation}
                            </span>
                          )}
                        </p>
                        {review.sourceScore !== undefined && review.source && (
                          <p className="text-white/60 text-xs uppercase tracking-[0.2em] mt-2">
                            {review.sourceScore}/10 ·{" "}
                            {review.source === "booking"
                              ? "Booking.com"
                              : review.source === "expedia"
                                ? "Expedia"
                                : review.source}
                          </p>
                        )}
                      </figcaption>
                    </figure>
                  </ScrollReveal>
                ))}
              </div>
            </div>
          </section>
        </>
      )}

      {/* Property-specific FAQs: unique per-property content for SEO + UX */}
      {faqs.length > 0 && (
        <>
          <BrandDivider />
          <section className="py-20 lg:py-28 bg-white">
            <div className="container mx-auto px-6 lg:px-12">
              <ScrollReveal className="max-w-3xl mx-auto mb-12 text-center">
                <p className="text-[var(--color-brand-anchor)] uppercase tracking-[0.3em] text-xs mb-4">
                  {t("faqEyebrow")}
                </p>
                <h2 className="text-3xl md:text-4xl lg:text-5xl text-[#24272a] tracking-tight font-light">
                  {t("faqHeading", { name: property.name })}
                </h2>
              </ScrollReveal>

              <div className="max-w-3xl mx-auto">
                <div className="border-t border-stone-200">
                  {faqs.map((faq, i) => {
                    const q = pickLocale(faq.q, locale);
                    const a = pickLocale(faq.a, locale);
                    return <PropertyFaqItem key={pickLocale(faq.q, "en")} q={q} a={a} />;
                  })}
                </div>
                <p className="mt-10 text-center text-stone-500">
                  {t.rich("faqMore", {
                    faq: (chunks) => (
                      <Link
                        href="/faq"
                        className="text-[var(--color-brand-anchor)] hover:opacity-70 transition-opacity underline underline-offset-4"
                      >
                        {chunks}
                      </Link>
                    ),
                    wa: (chunks) => (
                      <a
                        href="https://wa.me/27726188140"
                        target="_blank"
                        rel="noreferrer"
                        className="text-[var(--color-brand-anchor)] hover:opacity-70 transition-opacity underline underline-offset-4"
                      >
                        {chunks}
                      </a>
                    ),
                  })}
                </p>
              </div>
            </div>
          </section>
        </>
      )}

      {/* Awards */}
      {property.awards && property.awards.length > 0 && (
        <>
          <BrandDivider />
          <PropertyAwards awards={property.awards} />
        </>
      )}

      {/* Gallery */}
      {tailGallery.length > 0 && (
        <>
          <BrandDivider withMark />
          <section className="py-24 lg:py-32">
            <div className="container mx-auto px-6 lg:px-12">
              <ScrollReveal className="text-center mb-16">
                <p className="text-[var(--color-brand-anchor)] uppercase tracking-[0.3em] text-xs mb-4">
                  {t("galleryEyebrow")}
                </p>
                <h2 className="text-3xl md:text-4xl lg:text-5xl text-[#24272a] tracking-tight">
                  {t("galleryHeading")}
                </h2>
              </ScrollReveal>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-2 md:gap-4">
                {tailGallery.slice(0, 9).map((image, i) => {
                  // Mosaic: every 5th image spans 2 cols
                  const isWide = i % 5 === 2;
                  return (
                    <div
                      key={i}
                      className={`relative aspect-square overflow-hidden bg-stone-100 ${
                        isWide ? "md:col-span-2 md:aspect-[2/1]" : ""
                      }`}
                    >
                      <Image
                        src={image}
                        alt={`Urban Elephant at ${property.name}, ${pickOptional(property.location, locale) ?? "Cape Town"}: apartment and amenities, image ${i + 1}`}
                        fill
                        sizes="(max-width: 768px) 50vw, 33vw"
                        className="object-cover hover:scale-[1.02] transition-transform duration-700 ease-out"
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        </>
      )}

      {/* Closing call to action */}
      {property.bookingCtas && (
        <>
          <BrandDivider withMark />
          <section className="py-24 lg:py-32 bg-stone-50 relative overflow-hidden">
            <div
              className="absolute -top-1/2 -right-1/4 w-[60%] h-[180%] opacity-25 blur-3xl pointer-events-none"
              style={{ background: "var(--gradient-brand)" }}
            />
            <ScrollReveal className="container mx-auto px-6 lg:px-12 relative max-w-3xl text-center">
              <h2 className="text-3xl md:text-4xl lg:text-5xl text-[#24272a] tracking-tight font-light text-balance">
                {t("finalCtaHeading", { name: property.name })}
              </h2>
              <p className="text-stone-600 text-base lg:text-lg leading-relaxed mt-6">
                {canBook ? t("finalCtaBody") : t("finalCtaBodyOpening")}
              </p>
              <Button variant="primary" size="lg" asChild className="mt-8">
                <a
                  href={bookingHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={onBookingClick("property_final_cta")}
                >
                  {canBook ? (
                    t("bookDirect")
                  ) : (
                    <>
                      <WhatsAppIcon className="w-4 h-4 mr-2" />
                      {t("enquire")}
                    </>
                  )}
                </a>
              </Button>
            </ScrollReveal>
          </section>
        </>
      )}

      {/* Sticky booking bar, appears once user scrolls past hero */}
      <div
        className={`fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-stone-200 shadow-[0_-8px_32px_rgba(0,0,0,0.06)] transition-transform duration-500 ease-out ${
          showBookingBar ? "translate-y-0" : "translate-y-full"
        }`}
      >
        <div className="container mx-auto px-6 lg:px-12 py-3 sm:py-4 flex items-center justify-between gap-3 sm:gap-4">
          {/* The name only earns its space once there's room for it. On a phone
              the three actions matter more than repeating the page title. */}
          <div className="min-w-0 hidden sm:block">
            <p className="text-[10px] uppercase tracking-[0.3em] text-stone-400">
              {t("bookDirectGuarantee")}
            </p>
            <p className="text-[#24272a] text-base lg:text-lg font-light truncate">
              {property.name}
              <span className="text-stone-400 text-sm ml-2 hidden sm:inline">
                · {pickOptional(property.location, locale)}
              </span>
            </p>
          </div>

          {/* Call and WhatsApp sit alongside "check availability" so the hotline
              is a co-primary route to a booking, not a footnote. */}
          <div className="flex flex-1 items-center gap-2 sm:flex-none sm:gap-3">
            <a
              href={`tel:${PHONE_E164}`}
              onClick={() =>
                track("call_click", {
                  source: "property_sticky",
                  property: property.name,
                })
              }
              aria-label={tHotline("call", { number: PHONE_DISPLAY })}
              className="flex h-11 flex-1 items-center justify-center gap-2 rounded-full border border-[var(--color-brand-anchor)] px-3 text-sm font-bold text-[var(--color-brand-anchor)] transition-colors hover:bg-[var(--color-brand-wash)] sm:flex-none sm:px-4"
            >
              <Phone className="w-4 h-4 flex-shrink-0" />
              <span className="sm:hidden">{tHotline("callShort")}</span>
            </a>
            {canBook && (
            <a
              href={whatsappLink(
                tHotline("whatsappMessageProperty", { property: property.name }),
              )}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                track("whatsapp_click", {
                  source: "property_sticky",
                  property: property.name,
                })
              }
              aria-label={tHotline("whatsapp")}
              className="flex h-11 flex-1 items-center justify-center gap-2 rounded-full border border-[#25D366] px-3 text-sm font-bold text-[#128C7E] transition-colors hover:bg-[#25D366]/10 sm:flex-none sm:px-4"
            >
              <WhatsAppIcon className="w-4 h-4 flex-shrink-0" />
              <span className="sm:hidden">{tHotline("whatsappShort")}</span>
            </a>
            )}
            <Button variant="primary" size="lg" asChild className="flex-[1.4] sm:flex-none">
              <a
                href={bookingHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={onBookingClick("property_sticky")}
              >
                {canBook ? (
                  <>
                    <span className="sm:hidden">{t("bookShort")}</span>
                    <span className="hidden sm:inline">{t("checkAvailability")}</span>
                    <ExternalLink className="w-4 h-4 ml-2 hidden sm:inline" />
                  </>
                ) : (
                  <>
                    <WhatsAppIcon className="w-4 h-4 mr-2" />
                    <span className="sm:hidden">{t("enquireShort")}</span>
                    <span className="hidden sm:inline">{t("enquire")}</span>
                  </>
                )}
              </a>
            </Button>
          </div>
        </div>
      </div>

      {/* Bottom spacer so sticky bar doesn't overlap footer content */}
      <div aria-hidden className="h-20" />
    </article>
  );
}
