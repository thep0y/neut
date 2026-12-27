import {
  Card,
  CardContent,
  Carousel,
  CarouselContent,
  CarouselDots,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "~/index";
import type { Section } from "./shared";

const SLIDES = [1, 2, 3, 4, 5];

function Slide(props: { index: number; value: number }) {
  return (
    <CarouselItem index={props.index}>
      <div class="flex aspect-square items-center justify-center rounded-xl bg-muted text-4xl font-semibold">
        {props.value}
      </div>
    </CarouselItem>
  );
}

function CarouselBasic() {
  return (
    <div class="w-full max-w-md px-12">
      <Carousel loop class="w-full" aria-label="Basic slides">
        <CarouselContent>
          {SLIDES.map((value, index) => (
            <Slide index={index} value={value} />
          ))}
        </CarouselContent>
        <CarouselPrevious />
        <CarouselNext />
      </Carousel>
    </div>
  );
}

function CarouselAutoplay() {
  return (
    <div class="w-full max-w-md">
      <Carousel
        autoPlay
        autoPlayInterval={2500}
        loop
        class="w-full"
        aria-label="Autoplay slides"
      >
        <CarouselContent>
          {SLIDES.map((value, index) => (
            <Slide index={index} value={value} />
          ))}
        </CarouselContent>
        <CarouselDots />
      </Carousel>
    </div>
  );
}

function CarouselVertical() {
  return (
    <div class="w-full max-w-xs py-12">
      <Carousel
        orientation="vertical"
        loop
        class="w-full"
        aria-label="Vertical slides"
      >
        <CarouselContent class="h-64">
          {SLIDES.map((value, index) => (
            <CarouselItem index={index} class="basis-1/2">
              <div class="p-1">
                <Card>
                  <CardContent class="flex items-center justify-center p-6">
                    <span class="text-3xl font-semibold">{value}</span>
                  </CardContent>
                </Card>
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselPrevious />
        <CarouselNext />
      </Carousel>
    </div>
  );
}

export const carouselSections: Section[] = [
  {
    id: "carousel-basic",
    title: "Basic",
    description: "A horizontal carousel with previous and next buttons.",
    component: CarouselBasic,
  },
  {
    id: "carousel-autoplay",
    title: "Autoplay",
    description: "Advance slides automatically and show dot navigation.",
    component: CarouselAutoplay,
  },
  {
    id: "carousel-vertical",
    title: "Vertical",
    description: "Set orientation to vertical for a vertical carousel.",
    component: CarouselVertical,
  },
];
