import { afterEach, beforeEach, describe, expect, spyOn, test } from "bun:test";
import { notes } from "../lib/api-notes";
import type { Space } from "../lib/types";
import { useSpacesStore } from "./spaces-store";
import { useToastStore } from "./toast-store";

function space(id: number, name: string): Space {
  return { id, name, icon: "", position: id, theme: "" };
}

let listSpaces: ReturnType<typeof spyOn>;

beforeEach(() => {
  useSpacesStore.setState({ spaces: [space(1, "Home")], activeSpaceId: 1 });
  listSpaces = spyOn(notes, "listSpaces");
});

afterEach(() => {
  listSpaces.mockRestore();
});

describe("spaces store refreshLive", () => {
  test("shows a space an agent created from outside the app", async () => {
    listSpaces.mockResolvedValue([space(1, "Home"), space(2, "Brain Starter")]);

    await useSpacesStore.getState().refreshLive();

    expect(useSpacesStore.getState().spaces.map((item) => item.name)).toEqual(["Home", "Brain Starter"]);
  });

  test("keeps the space the user is in", async () => {
    listSpaces.mockResolvedValue([space(1, "Home"), space(2, "Brain Starter")]);

    await useSpacesStore.getState().refreshLive();

    expect(useSpacesStore.getState().activeSpaceId).toBe(1);
  });

  test("leaves the list untouched when nothing changed", async () => {
    const before = useSpacesStore.getState().spaces;
    listSpaces.mockResolvedValue([space(1, "Home")]);

    await useSpacesStore.getState().refreshLive();

    expect(useSpacesStore.getState().spaces).toBe(before);
  });

  test("moves to another space when the open one was deleted outside", async () => {
    useSpacesStore.setState({ spaces: [space(1, "Home"), space(2, "Work")], activeSpaceId: 2 });
    listSpaces.mockResolvedValue([space(1, "Home")]);

    await useSpacesStore.getState().refreshLive();

    expect(useSpacesStore.getState().activeSpaceId).toBe(1);
  });
});

describe("spaces store move", () => {
  const three = [space(1, "Home"), space(2, "Work"), space(3, "Study")];
  let moveSpace: ReturnType<typeof spyOn>;

  beforeEach(() => {
    useSpacesStore.setState({ spaces: three, activeSpaceId: 1 });
    useToastStore.setState({ message: null });
    moveSpace = spyOn(notes, "moveSpace");
  });

  afterEach(() => {
    moveSpace.mockRestore();
  });

  test("reorders the list right away and tells the backend", async () => {
    moveSpace.mockResolvedValue(undefined);
    listSpaces.mockResolvedValue([space(3, "Study"), space(1, "Home"), space(2, "Work")]);

    const pending = useSpacesStore.getState().move(3, 0);

    expect(useSpacesStore.getState().spaces.map((item) => item.id)).toEqual([3, 1, 2]);
    await pending;
    expect(moveSpace).toHaveBeenCalledWith(3, 0);
  });

  test("keeps the open space", async () => {
    moveSpace.mockResolvedValue(undefined);
    listSpaces.mockResolvedValue([space(3, "Study"), space(1, "Home"), space(2, "Work")]);

    await useSpacesStore.getState().move(3, 0);

    expect(useSpacesStore.getState().activeSpaceId).toBe(1);
  });

  test("reloads the real order and shows a message when the backend refuses", async () => {
    moveSpace.mockRejectedValue("space not found");
    listSpaces.mockResolvedValue([space(1, "Home"), space(2, "Work")]);

    await useSpacesStore.getState().move(3, 0);

    expect(useSpacesStore.getState().spaces.map((item) => item.id)).toEqual([1, 2]);
    expect(useToastStore.getState().message).toBe("space not found");
  });

  test("does nothing for an unknown space", async () => {
    await useSpacesStore.getState().move(99, 0);

    expect(moveSpace).not.toHaveBeenCalled();
  });

  test("does nothing when the space would stay where it is", async () => {
    await useSpacesStore.getState().move(1, 0);

    expect(moveSpace).not.toHaveBeenCalled();
  });
});
