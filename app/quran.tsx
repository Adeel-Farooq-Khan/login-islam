import React, { useEffect, useState } from 'react';
import { View, Text, FlatList } from 'react-native';
import SQLite from 'react-native-sqlite-storage';

SQLite.enablePromise(true);

export default function Quran() {
  const [tables, setTables] = useState<string[]>([]);

  useEffect(() => {
    const openDB = async () => {
      try {
        // Open the prebuilt database from assets
        const db = await SQLite.openDatabase({
          name: 'quran.db',
          createFromLocation: 1, // <-- use prebuilt asset
        });

        // Query table names
        db.transaction((tx) => {
          tx.executeSql(
            "SELECT name FROM sqlite_master WHERE type='table';",
            [],
            (_tx, resultSet) => {
              const tableNames: string[] = [];
              for (let i = 0; i < resultSet.rows.length; i++) {
                tableNames.push(resultSet.rows.item(i).name);
              }
              setTables(tableNames);
              console.log('Tables in Quran DB:', tableNames);
            },
            (_tx, error) => {
              console.log('Error querying tables:', error);
              return true;
            }
          );
        });
      } catch (error) {
        console.log('Error opening DB:', error);
      }
    };

    openDB();
  }, []);

  return (
    <View style={{ flex: 1, padding: 20, marginTop: 50 }}>
      <Text style={{ fontSize: 18, fontWeight: 'bold', marginBottom: 10 }}>
        Tables in Quran DB:
      </Text>
      <FlatList
        data={tables}
        keyExtractor={(item) => item}
        renderItem={({ item }) => (
          <Text style={{ fontSize: 16, paddingVertical: 5 }}>{item}</Text>
        )}
      />
    </View>
  );
}
