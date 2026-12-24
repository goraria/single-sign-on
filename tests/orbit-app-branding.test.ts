import { expect, it } from "vitest";
import {
  Clapperboard,
  SatelliteDish,
  LibraryBig,
  ListTodo,
  Store,
  MessageCircle,
} from "@gorth-com/primitive/cores/lucide";
import { authOrbitData } from "@/utils/constant";

it("uses each app's canonical name, Lucide icon and professional background in the orbit", () => {
  expect(authOrbitData.navSecondary).toEqual([
    {
      title: "GorCer",
      url: "",
      icon: MessageCircle,
      description: "var(--professional-minor)",
    },
    {
      title: "GorBox",
      url: "",
      icon: Clapperboard,
      description: "var(--professional-fourth)",
    },
    {
      title: "GorDex",
      url: "",
      icon: LibraryBig,
      description: "var(--professional-second)",
    },
    {
      title: "GorMea",
      url: "",
      icon: SatelliteDish,
      description: "var(--professional-fifth)",
    },
    {
      title: "GorTou",
      url: "",
      icon: ListTodo,
      description: "var(--professional-third)",
    },
    {
      title: "GorSop",
      url: "",
      icon: Store,
      description: "var(--professional-first)",
    },
  ]);
});
