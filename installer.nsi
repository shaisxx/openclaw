; OpenClaw Windows 安装程序 - NSIS 脚本
; 使用方法：makensis installer.nsi

!include "MUI2.nsh"
!include "FileFunc.nsh"
!include "x64.nsh"

; 产品信息
!define PRODUCT_NAME "OpenClaw"
!define PRODUCT_VERSION "2026.3.28"
!define PRODUCT_PUBLISHER "OpenClaw"
!define PRODUCT_WEB_SITE "https://openclaw.ai"
!define PRODUCT_UNINST_KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\${PRODUCT_NAME}"
!define PRODUCT_INSTALL_DIR "$PROGRAMFILES\OpenClaw"

; 安装包设置
Name "${PRODUCT_NAME} v${PRODUCT_VERSION}"
OutFile "dist\openclaw-installer.exe"
InstallDir "${PRODUCT_INSTALL_DIR}"
InstallDirRegKey HKLM "${PRODUCT_UNINST_KEY}" "InstallLocation"
RequestExecutionLevel admin

; 图标 (可选)
; !define MUI_ICON "assets\icon.ico"
; !define MUI_UNICON "assets\icon.ico"

; 页面设置
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_LICENSE "LICENSE"
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH

!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_UNPAGE_FINISH

!insertmacro MUI_LANGUAGE "English"
!insertmacro MUI_LANGUAGE "SimpChinese"

; 安装页面文本
!define MUI_WELCOMEPAGE_TITLE "欢迎使用 OpenClaw 安装向导"
!define MUI_WELCOMEPAGE_TEXT "本向导将指导您完成 OpenClaw 的安装。$\r$\n$\r$\n建议先关闭所有正在运行的程序，以确保安装过程顺利完成。"

!define MUI_DIRECTORYPAGE_TEXT_TOP "选择安装目录"
!define MUI_DIRECTORYPAGE_TEXT_DESTINATION "OpenClaw 将安装到以下目录："

!define MUI_FINISHPAGE_TITLE "安装完成"
!define MUI_FINISHPAGE_TEXT "OpenClaw 已成功安装到您的计算机。$\r$\n$\r$\n点击"完成"关闭安装向导。"
!define MUI_FINISHPAGE_RUN "$INSTDIR\openclaw.cmd"
!define MUI_FINISHPAGE_RUN_TEXT "运行 OpenClaw"

; 安装部分
Section "OpenClaw 主程序" SecMain
  SectionIn RO

  SetOutPath "$INSTDIR"

  ; 复制主文件
  File "dist\win\openclaw-win-x64.exe"
  File "dist\win\openclaw.cmd"
  File "openclaw.mjs"
  File "package.json"
  File "README.md"
  File "LICENSE"

  ; 复制资源目录
  SetOutPath "$INSTDIR\dist"
  File /r "dist\*.*"

  SetOutPath "$INSTDIR\skills"
  File /r "skills\*.*"

  SetOutPath "$INSTDIR\assets"
  File /r "assets\*.*"

  ; 创建开始菜单快捷方式
  CreateDirectory "$SMPROGRAMS\OpenClaw"
  CreateShortcut "$SMPROGRAMS\OpenClaw\OpenClaw.lnk" "$INSTDIR\openclaw.cmd"
  CreateShortcut "$SMPROGRAMS\OpenClaw\卸载 OpenClaw.lnk" "$INSTDIR\uninstall.exe"

  ; 创建桌面快捷方式
  CreateShortcut "$DESKTOP\OpenClaw.lnk" "$INSTDIR\openclaw.cmd"

  ; 写入注册表
  WriteRegStr HKLM "${PRODUCT_UNINST_KEY}" "DisplayName" "${PRODUCT_NAME}"
  WriteRegStr HKLM "${PRODUCT_UNINST_KEY}" "UninstallString" "$INSTDIR\uninstall.exe"
  WriteRegStr HKLM "${PRODUCT_UNINST_KEY}" "DisplayVersion" "${PRODUCT_VERSION}"
  WriteRegStr HKLM "${PRODUCT_UNINST_KEY}" "Publisher" "${PRODUCT_PUBLISHER}"
  WriteRegStr HKLM "${PRODUCT_UNINST_KEY}" "URLInfoAbout" "${PRODUCT_WEB_SITE}"
  WriteRegStr HKLM "${PRODUCT_UNINST_KEY}" "InstallLocation" "$INSTDIR"

  ; 写入卸载程序
  WriteUninstaller "$INSTDIR\uninstall.exe"

  ; 添加到 PATH (可选)
  Push "$INSTDIR"
  Call AddToPath

SectionEnd

Section "创建环境变量" SecEnv
  ; 创建 OPENCLAW_HOME 环境变量
  WriteRegExpandStr HKLM "SYSTEM\CurrentControlSet\Control\Session Manager\Environment" "OPENCLAW_HOME" "$INSTDIR"
  SendMessage ${HWND_BROADCAST} ${WM_WININICHANGE} 0 "STR:Environment" /TIMEOUT=5000
SectionEnd

; 卸载部分
Section "Uninstall"
  ; 删除文件
  Delete "$INSTDIR\openclaw-win-x64.exe"
  Delete "$INSTDIR\openclaw.cmd"
  Delete "$INSTDIR\openclaw.mjs"
  Delete "$INSTDIR\package.json"
  Delete "$INSTDIR\README.md"
  Delete "$INSTDIR\LICENSE"
  Delete "$INSTDIR\uninstall.exe"

  RmDir /r "$INSTDIR\dist"
  RmDir /r "$INSTDIR\skills"
  RmDir /r "$INSTDIR\assets"

  ; 删除快捷方式
  Delete "$SMPROGRAMS\OpenClaw\OpenClaw.lnk"
  Delete "$SMPROGRAMS\OpenClaw\卸载 OpenClaw.lnk"
  Delete "$DESKTOP\OpenClaw.lnk"

  RmDir "$SMPROGRAMS\OpenClaw"
  RmDir "$INSTDIR"

  ; 删除注册表
  DeleteRegKey HKLM "${PRODUCT_UNINST_KEY}"
  DeleteRegValue HKLM "SYSTEM\CurrentControlSet\Control\Session Manager\Environment" "OPENCLAW_HOME"

  ; 从 PATH 移除 (可选)
  Push "$INSTDIR"
  Call RemoveFromPath

SectionEnd

; 函数：添加到 PATH
Function AddToPath
  Exch $0
  Push $1
  Push $2

  ReadRegStr $1 HKLM "SYSTEM\CurrentControlSet\Control\Session Manager\Environment" "Path"
  StrCmp $1 "" 0 +2
  ReadRegStr $1 HKCU "Environment" "Path"

  ; 检查是否已存在
  Push "$1;$0"
  Call StrStr
  Pop $2
  StrCmp $2 "" +2
  Goto Done

  ; 添加到 PATH
  ReadRegStr $1 HKLM "SYSTEM\CurrentControlSet\Control\Session Manager\Environment" "Path"
  StrCmp $1 "" 0 +2
  ReadRegStr $1 HKCU "Environment" "Path"

  StrCpy $2 "$1;$0"
  WriteRegExpandStr HKLM "SYSTEM\CurrentControlSet\Control\Session Manager\Environment" "Path" "$2"
  SendMessage ${HWND_BROADCAST} ${WM_WININICHANGE} 0 "STR:Environment" /TIMEOUT=5000

Done:
  Pop $2
  Pop $1
  Pop $0
FunctionEnd

Function StrStr
  Exch $R1 ; $R1 = 子串
  Exch
  Exch $R2 ; $R2 = 字符串
  Push $R3
  Push $R4
  Push $R5

  StrLen $R3 $R1
  StrCpy $R4 0
  StrLen $R5 $R2

  loop:
    IntCmp $R4 $R5 done 0 0
    Push $R4
    IntOp $R4 $R4 + 1
    Pop $R4
    StrCpy $R5 $R2 $R3 $R4
    StrCmp $R5 $R1 found
    Goto loop

  found:
    StrCpy $R1 $R2 "" $R4
    Goto done2

  done:
    StrCpy $R1 ""

  done2:
    Pop $R5
    Pop $R4
    Pop $R3
    Pop $0
    Push $R1
FunctionEnd

; 函数：从 PATH 移除
Function RemoveFromPath
  Exch $0
  Push $1
  Push $2
  Push $3

  ReadRegStr $1 HKLM "SYSTEM\CurrentControlSet\Control\Session Manager\Environment" "Path"
  StrCmp $1 "" 0 +2
  ReadRegStr $1 HKCU "Environment" "Path"

  ; 替换路径
  StrCpy $2 "$1;$0"
  StrCpy $3 "$1"

  ; 移除路径
  Push "$0"
  Push "$1"
  Call ReplaceStr
  Pop $3

  WriteRegExpandStr HKLM "SYSTEM\CurrentControlSet\Control\Session Manager\Environment" "Path" "$3"
  SendMessage ${HWND_BROADCAST} ${WM_WININICHANGE} 0 "STR:Environment" /TIMEOUT=5000

  Pop $3
  Pop $2
  Pop $1
  Pop $0
FunctionEnd

Function ReplaceStr
  Exch $R1 ; 要替换的字符串
  Exch
  Exch $R2 ; 原字符串
  Push $R3
  Push $R4

  StrCpy $R3 ""
  StrCpy $R4 $R2

  loop:
    StrCpy $R2 $R4 "" 0
    StrLen $R3 $R1
    StrCpy $R4 $R2 $R3
    StrCmp $R4 $R1 found
    Goto done

  found:
    StrCpy $R2 $R2 $R3
    StrCpy $R3 $R2
    Goto loop

  done:
    Pop $R4
    Pop $R1
    Push $R3
FunctionEnd

; 安装描述
LangString DESC_SecMain ${LANG_ENGLISH} "安装 OpenClaw 主程序和必要文件"
LangString DESC_SecMain ${LANG_SIMPCHINESE} "安装 OpenClaw 主程序和必要文件"
LangString DESC_SecEnv ${LANG_ENGLISH} "创建 OPENCLAW_HOME 环境变量"
LangString DESC_SecEnv ${LANG_SIMPCHINESE} "创建 OPENCLAW_HOME 环境变量"

!insertmacro MUI_FUNCTION_DESCRIPTION_BEGIN
  !insertmacro MUI_DESCRIPTION_TEXT ${SecMain} $(DESC_SecMain)
  !insertmacro MUI_DESCRIPTION_TEXT ${SecEnv} $(DESC_SecEnv)
!insertmacro MUI_FUNCTION_DESCRIPTION_END
