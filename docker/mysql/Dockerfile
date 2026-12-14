FROM mysql:8.4

ENV MYSQL_DATABASE=tscob2g_singlepage

CMD ["mysqld", "--character-set-server=utf8mb4", "--collation-server=utf8mb4_unicode_ci"]

# Any .sql or .sql.gz file placed in docker/mysql/init/ is automatically
# executed on first container startup when /var/lib/mysql is empty.
COPY ./init/ /docker-entrypoint-initdb.d/
