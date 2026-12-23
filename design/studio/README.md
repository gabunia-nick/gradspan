# Approved Studio design

This folder preserves the approved visual direction for the gradient editor.

- `approved.html`: standalone, static HTML mockup.
- `approved.png`: reference screenshot captured at 1440 pixels wide.

The design uses a light workspace, a left inspector for layers and gradient
controls, and a large canvas. The header contains the app identity, undo/redo,
and Export CSS.

Approved refinements:

- Remove the “In this gradient” palette section.
- Remove the title inside the gradient preview.
- Remove “Live preview” and “CSS background · 2 layers” beneath the preview.
- Remove the draft badge and untitled gradient/project name from the header.
- Use the freed space for a larger canvas.
- Do not add gradient saving or project management functionality.

The application name is Gradspan. The HTML and screenshot use the approved branding.
Controls in the HTML are visual references. The working Studio implementation
is in `src/`, with its styles in `src/styles/studio.scss`. The application bundles
IBM Plex Sans, IBM Plex Mono, and Space Grotesk in `public/fonts/`, alongside
their licenses. The standalone HTML uses local font families with system
fallbacks. The screenshot records the approved rendering.

## Responsive breakpoint requirements

The responsive extension keeps breakpoint selection above the canvas, with a
settings icon inside each tab. Its settings open in an anchored overlay that
leaves the preview dimensions unchanged. Inheritance explanatory notices are
omitted. The Base breakpoint is fixed at 0 px; thresholds are unique positive
whole pixel values. Preview widths are supported from 0 to 10000 px, including the Base interval
when the first threshold is 1 px.

The preview renders the exported CSS inside an iframe with its own viewport.
Visual scaling changes neither that viewport nor the active media queries.
Unchanged layer and color-stop properties flow from smaller breakpoints;
explicit changes apply at their breakpoint and above. Structural changes use
stable layer and stop IDs. Deleting a breakpoint removes its overrides.

The following scenarios define the expected behavior before unit coverage is
written. Canvas and overlay scenarios require browser verification.

```gherkin
Feature: Responsive gradient composition
  Scenario: Minimum widths include their boundary
    Given breakpoints at 0, 640, and 1024 pixels
    When the preview crosses 640 or 1024 pixels
    Then the breakpoint beginning at that exact width is active
    And the preceding width uses the smaller breakpoint

  Scenario: Only changed properties are overridden
    Given Medium overrides the radial X position and Wide overrides Y
    When Base changes its color and radial position
    Then both larger breakpoints receive the new color
    And Medium keeps its X and receives the new Y
    And Wide keeps both explicit position overrides

  Scenario: Color-stop positions are independent
    Given Medium overrides a color stop's From position
    When Base changes that stop's To position
    Then Medium keeps its From position and receives the new To position

  Scenario: Layer structure changes at the selected breakpoint
    Given Base has two layers and Medium adds and reorders a layer
    When Medium removes one of the Base layers
    Then Base retains its original layers
    And Medium and Wide use the changed layer structure
    And later Base additions remain available in larger views

  Scenario: Invalid thresholds cannot change the composition
    Given Base and a breakpoint starting at 640 pixels
    When a duplicate, zero, negative, fractional, or excessive threshold is submitted
    Then the definition is rejected
    And Base cannot be deleted or moved from zero

  Scenario: Undo restores responsive edits and definitions
    Given Medium has a gradient override
    When Medium is deleted and the deletion is undone
    Then its definition and gradient override return
    And redo removes it again
    And a new edit after undo clears the redo branch

  Scenario: CSS exports the responsive composition
    Given Medium changes the composition and Wide hides every layer
    When CSS is copied
    Then Base is defined outside media queries
    And ordered minimum-width rules apply the Medium composition and Wide's none value
    And unchanged breakpoints need no additional rule

  Scenario: The preview has an independent viewport
    Given the application window remains at a fixed width
    When the iframe width crosses a breakpoint
    Then the iframe's media query and rendered gradient change
    And display zoom does not change its internal width

  Scenario: Settings do not consume preview space
    Given the preview is visible
    When a tab's settings icon is clicked
    Then that breakpoint's form opens in an anchored overlay
    And the canvas size and position remain unchanged
    And Apply, Cancel, Escape, and outside clicks close the overlay appropriately

  Scenario: Existing editor controls remain available
    Given a responsive composition
    When layers and stops are edited, reordered, hidden, or removed
    Then the current breakpoint and affected larger previews update
    And undo, redo, expanded view, resizing, and the transparency grid continue to work
```

### Editing safeguards

```gherkin
Feature: Consistent responsive editing
  Scenario: Move a color band
    Given a stop with positions in pixels
    When the slider moves the start by one pixel
    Then both positions move by one pixel
    And a trailing position in a different unit stays unchanged

  Scenario: Prevent incompatible stop removals
    Given Medium has removed the first of three stops
    When Base tries to remove the second stop
    Then the deletion is blocked
    And removing the first stop at Base remains possible

  Scenario: A breakpoint providing an extra stop disappears
    Given Medium adds a third stop and Wide removes an inherited stop
    When Medium is deleted
    Then Wide retains at least two stops

  Scenario: Rename a breakpoint
    Given the preview is at 900 pixels within Medium
    When Medium is renamed
    Then the preview stays at 900 pixels

  Scenario: Undo one drag
    Given a drag changes a property several times
    When I undo and redo the drag
    Then undo restores the initial value and redo restores the final value

  Scenario: Cancel a live edit
    Given an inherited property and an available redo
    When I edit the property and press Escape
    Then the original inheritance and redo are restored

  Scenario: Cancel a width change in the browser
    Given a custom preview width
    When I type a different width and press Escape
    Then the original width and selection return

  Scenario: Preview in full screen in the browser
    Given an edit that can be undone
    When I use history shortcuts on the selector or inside the preview
    Then the composition stays unchanged

  Scenario: Dismiss settings in the browser
    Given breakpoint settings are open
    When I click another input
    Then settings close and that input keeps focus
```

### Radial position handle

```gherkin
Feature: Move a radial origin on the canvas
  Scenario: Preserve mixed units while moving
    Given an 800 by 640 preview with X at 25% and Y at 100px
    When the origin moves 80 pixels right and 32 pixels down
    Then X is 35% and Y is 132px
    And a stationary axis keeps its original text and inheritance

  Scenario: Resolve relative units in the preview
    Given an 800 by 640 preview with a 16 pixel font
    When origin coordinates use em, rem, vw, or vh
    Then their handle positions use the preview dimensions and font
    And dragging preserves those units

  Scenario: Move beyond the preview boundary
    Given an origin at negative X or Y above 100 percent
    When the origin is dragged
    Then its position remains valid beyond the preview edges
    And the edge handle remains available to bring it back

  Scenario: Interact with the handle in the browser
    Given a selected visible radial layer
    When I drag its canvas handle at any preview zoom
    Then the gradient and X/Y inputs move together at the current breakpoint
    And Shift locks the dominant axis
    And Escape or pointer cancellation restores the original position
    And undo reverses the whole drag
    And arrow keys move by one pixel or ten pixels with Shift
    And the handle is absent for hidden or linear layers and full-screen preview
```

### Additional gradient controls

```gherkin
Feature: Edit gradient appearance across breakpoints
  Scenario: Export shared appearance settings
    Given a repeating linear or radial gradient with an interpolation space
    When CSS is copied or previewed
    Then the gradient uses the repeating function and selected color space
    And a hue method is emitted only for a polar color space

  Scenario: Size radial gradients
    Given a circle or ellipse
    When a size preset or custom radii are selected
    Then CSS uses the chosen extent or valid nonnegative radii
    And circle radii use lengths and ellipse radii allow percentages
    And changing one ellipse radius leaves the other radius inherited

  Scenario: Bias a transition
    Given two adjacent color stops, including bands or implicit positions
    When the midpoint is moved to 25 percent of their gap
    Then the CSS color hint is a quarter of the way from the first band's end to the next stop
    And a mixed-unit hint stays valid when the viewport changes
    And overlapping stops do not emit an invalid hint

  Scenario: Preserve responsive edits
    Given shared settings, radii, and midpoint overrides at Medium
    When untouched values change at Base
    Then Medium inherits the untouched values and retains its overrides
    And undo and redo restore these edits

  Scenario: Drag editor controls in the browser
    Given a selected gradient
    When radial radius handles or transition midpoint diamonds are dragged
    Then the preview and inputs update together and one undo reverses the gesture
    And Escape cancels the gesture
    And keyboard adjustments are available
    And radius handles preserve units and account for preview zoom
    And expanded preview contains no editing handles

  Scenario: Choose a linear direction in the browser
    Given a linear gradient
    When the angle input or draggable gradient disc is adjusted
    Then its angle input, rotating disc, preview and exported CSS agree
```

### Sizing calculations

```gherkin
Feature: Size the displayed preview
  Scenario: Fit the whole composition
    Given a 960 by 640 gradient and a 1200 by 600 available area
    When Fit is selected
    Then the display scale is 0.9375 and the full composition is visible
    And Fit can enlarge a small composition to use the available area

  Scenario: Cover the preview area
    Given a 960 by 640 gradient and a 1200 by 600 available area
    When Cover is selected
    Then the display scale is 1.25 and the excess is cropped centrally

  Scenario: Fit one dimension
    Given a 960 by 640 gradient and a 1200 by 600 available area
    When Fit Width or Fit Height is selected
    Then the display scale is 1.25 or 0.9375 respectively
    And fixed percentage zoom remains available

  Scenario: Keep breakpoint behavior in the browser
    Given a chosen breakpoint and any editor zoom
    When the preview is zoomed visually or expanded
    Then its internal iframe viewport and exported CSS remain unchanged
    And no bottom helper labels or readout are shown
```

### Exported composition sizing

The sizing choice applies to the complete layered composition. Editor zoom controls
magnification of the target preview. A shared design width/height supplies the
composition's proportions and can be edited. Fill retains the existing responsive
stretch behavior. Fit, Cover, Fit Width, Fit Height, and Original preserve the
design proportions. Settings inherit independently through breakpoints.

```gherkin
Feature: Export the same composition sizing shown in the editor
  Scenario: Fit or cover a target
    Given a 960 by 640 design and a 600 by 600 target
    When Fit is selected
    Then the composition is 600 by 400, centered in the target
    When Cover is selected
    Then the composition is 900 by 600 and centrally cropped
    And width, height, and original-size modes use their corresponding scale

  Scenario: Inherit sizing settings
    Given Medium overrides only sizing mode and design width
    When Base changes the design height
    Then Medium inherits the height and retains its mode and width
    And undo and redo restore sizing edits
    And invalid or zero design dimensions are rejected

  Scenario: Export the complete composition
    Given any breakpoint uses composition sizing
    When CSS is copied
    Then a single shared drawing surface contains all visible layers
    And its dimensions, centering, and scale match the selected sizing mode
    And media queries still select responsive styles by viewport width

  Scenario: Preserve authored relative lengths
    Given a sized composition uses vw, vh, em, and rem lengths
    When its CSS is exported
    Then those lengths refer to the shared design viewport and its 16px authoring font
    And percentage stops and positions remain proportional

  Scenario: Preview and edit in the browser
    Given a selected sizing mode and design dimensions
    When the preview target changes size or the editor zoom changes
    Then preview and exported CSS produce the same visual result
    And drag handles match the scaled and centered composition
    And changing zoom does not change exported CSS
    And full-screen mode remains preview-only
```

### Width and height breakpoints

A rule matches when both minimum dimensions are met. Zero leaves that axis
unrestricted. Base stays at 0 × 0. Rules cascade in ascending minimum width,
then ascending minimum height. Only matching rules contribute overrides. Clicking
a tab chooses a preview size where that rule has the highest precedence.

```gherkin
Feature: Responsive gradient rules on two dimensions
  Scenario: Match exact width and height boundaries
    Given a rule starting at width 800 and height 700
    When the preview is 800 by 699 or 799 by 700
    Then the rule does not apply
    When the preview is 800 by 700
    Then the rule applies
    And height-only rules can leave minimum width at zero

  Scenario: Combine overlapping rules
    Given a height-only rule changes a color above 800 pixels
    And a width-only rule changes an angle above 1024 pixels
    When both conditions match
    Then both changes apply
    And at a shorter height the color reverts while the angle remains
    And overlapping sizing fields follow the same matching rule order

  Scenario: Select a breakpoint tab
    Given height-only, width-only, and combined rules
    When a tab is selected
    Then both preview dimensions are chosen to make that rule active
    And preview resizing does not add undo history

  Scenario: Validate two dimensions
    Given Base at zero width and zero height
    When another rule uses the same width with a different height
    Then it is allowed
    And an identical dimension pair, two unrestricted axes, or invalid heights are rejected
    And undo restores an edited or deleted rule with both dimensions

  Scenario: Keep every effective gradient valid
    Given overlapping height and width rules remove different stops
    When a stop is removed in an earlier rule
    Then the deletion is blocked if any matching combination would have fewer than two stops

  Scenario: Export intersecting rules
    Given overlapping width and height rules
    When CSS is copied
    Then width-only, height-only, and combined media queries render the resolved composition
    And intersections preserve all matching overrides and sizing settings

  Scenario: Preview height in the browser
    Given a fixed application window
    When preview height is typed or dragged at any zoom
    Then the iframe's actual height changes and its height media queries respond
    And Escape cancels typed height edits
    And expanded mode preserves both preview dimensions without editing controls
```

### Clear all layers

The approved second variant places Clear all beside Layers and opens an anchored
confirmation. Clearing affects the whole composition across every breakpoint.
Breakpoint definitions, composition sizing, and preview dimensions are preserved.
Existing undo/redo restores or reapplies the complete action.

```gherkin
Feature: Start an empty composition
  Scenario: Clear layers across every responsive view
    Given Base layers and width/height breakpoint overrides with additional layers
    And customized composition sizing and preview dimensions
    When I confirm Clear layers
    Then every responsive view is empty and no layer is selected
    And breakpoint definitions, sizing settings, and preview dimensions remain unchanged
    And exported backgrounds are none

  Scenario: Undo or redo clearing
    Given responsive layer edits and a redo branch
    When I clear the composition
    Then clearing is a single undo step and replaces the obsolete redo branch
    When I undo
    Then the previous composition, selection, and overrides are restored
    When I redo
    Then all responsive views are empty again

  Scenario: Add after clearing
    Given a cleared composition
    When I add a linear or radial layer
    Then it appears in the selected breakpoint and its matching descendants
    And old layers and overrides do not reappear
    And clearing an already empty composition adds no history

  Scenario: Confirm or dismiss in the browser
    Given any view contains layers, including hidden layers
    When I click Clear all beside Layers
    Then the anchored confirmation initially focuses Cancel
    And Cancel, Escape, or an outside preview click leaves the composition unchanged
    And confirming clears the layers and focuses Add gradient layer
    And Clear all is disabled when every view is empty
    And full-screen preview never shows this dialog or action
```

### CSS export dialog

```gherkin
Feature: Review CSS before copying
  Scenario: Open the export
    Given a responsive composition with sizing and width/height breakpoint rules
    When I click Export CSS in the header
    Then a modal shows the complete stylesheet used by the preview
    And opening the dialog leaves the clipboard and composition unchanged
    And the CSS is read-only and selectable

  Scenario: Copy the stylesheet
    Given the export dialog is open
    When I click Copy CSS inside the dialog
    Then the complete displayed stylesheet is copied
    And success is announced inside the dialog
    And browsers without the clipboard API use the selectable CSS for copying
    And a clipboard failure selects the CSS and explains how to copy manually

  Scenario: Close and navigate the dialog
    Given the export dialog is open
    When I use Tab, scroll the code, or press undo keys
    Then focus remains in the dialog and the editor stays unchanged
    When I close it with the close button, Escape, or a backdrop click
    Then focus returns to Export CSS
    And dragging a text selection outside the dialog does not dismiss it
    And the dialog fits desktop, phone, and short landscape viewports
```
