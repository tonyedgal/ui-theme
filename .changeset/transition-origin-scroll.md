---
'@ui-theme/react-native': patch
---

A screen transition that starts from a view now starts in the correct place when
the view is inside a scroll view. Before, the start position ignored the scroll
position.
