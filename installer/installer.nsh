; Etapa extra do instalador: instala os componentes da Microsoft que estiverem faltando.
; Os .msi vêm em resources\prereqs (baixados por scripts/fetch-prereqs.js) e são apagados no final.
!include LogicLib.nsh

!macro customInstall
  SetRegView 64
  StrCpy $R9 "$INSTDIR\resources\prereqs"

  ; 1) ODBC Driver 18 (o sqlcmd depende dele)
  ReadRegStr $0 HKLM "SOFTWARE\ODBC\ODBCINST.INI\ODBC Driver 18 for SQL Server" "Driver"
  ${If} $0 == ""
    DetailPrint "Instalando o Microsoft ODBC Driver 18 for SQL Server..."
    ExecWait '"$SYSDIR\msiexec.exe" /i "$R9\msodbcsql.msi" /qn /norestart IACCEPTMSODBCSQLLICENSETERMS=YES ADDLOCAL=ALL' $1
    DetailPrint "ODBC Driver 18: código de saída $1"
  ${Else}
    DetailPrint "ODBC Driver 18 já instalado."
  ${EndIf}

  ; 2) sqlcmd (Microsoft Command Line Utilities for SQL Server)
  ${IfNot} ${FileExists} "$PROGRAMFILES64\Microsoft SQL Server\Client SDK\ODBC\180\Tools\Binn\SQLCMD.EXE"
  ${AndIfNot} ${FileExists} "$PROGRAMFILES64\Microsoft SQL Server\Client SDK\ODBC\170\Tools\Binn\SQLCMD.EXE"
    DetailPrint "Instalando o sqlcmd (Microsoft Command Line Utilities)..."
    ExecWait '"$SYSDIR\msiexec.exe" /i "$R9\MsSqlCmdLnUtils.msi" /qn /norestart IACCEPTMSSQLCMDLNUTILSLICENSETERMS=YES' $1
    DetailPrint "sqlcmd: código de saída $1"
  ${Else}
    DetailPrint "sqlcmd já instalado."
  ${EndIf}

  ; 3) Um SQL Server: se não houver nenhuma instância nem LocalDB, instala o LocalDB
  StrCpy $0 ""
  StrCpy $2 ""
  EnumRegValue $0 HKLM "SOFTWARE\Microsoft\Microsoft SQL Server\Instance Names\SQL" 0
  EnumRegKey $2 HKLM "SOFTWARE\Microsoft\Microsoft SQL Server Local DB\Installed Versions" 0
  ${If} $0 == ""
  ${AndIf} $2 == ""
    DetailPrint "Instalando o SQL Server Express LocalDB (pode levar alguns minutos)..."
    ExecWait '"$SYSDIR\msiexec.exe" /i "$R9\SqlLocalDB.msi" /qn /norestart IACCEPTSQLLOCALDBLICENSETERMS=YES' $1
    DetailPrint "LocalDB: código de saída $1"
  ${Else}
    DetailPrint "SQL Server encontrado ($0$2), o LocalDB não é necessário."
  ${EndIf}

  ; os instaladores não precisam ficar no disco
  Delete "$R9\*.msi"
  RMDir "$R9"
!macroend
