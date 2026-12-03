; Installateur Windows : la langue choisie au début de l'installation (français ou anglais)
; est écrite dans lang.txt à côté de SkyForge.exe. Au premier lancement, le jeu démarre
; dans cette langue ; ensuite, c'est le réglage « Langue » des paramètres qui compte.
!macro customInstall
  FileOpen $0 "$INSTDIR\lang.txt" w
  ${If} $LANGUAGE == 1036
    FileWrite $0 "fr"
  ${Else}
    FileWrite $0 "en"
  ${EndIf}
  FileClose $0
!macroend

!macro customUnInstall
  Delete "$INSTDIR\lang.txt"
!macroend
