{{- define "passos.name" -}}
{{- default .Chart.Name .Values.nameOverride | trunc 63 | trimSuffix "-" }}
{{- end }}

{{- define "passos.fullname" -}}
{{- printf "%s-%s" .Release.Name (include "passos.name" .) | trunc 63 | trimSuffix "-" }}
{{- end }}
